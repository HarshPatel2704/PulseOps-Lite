import { jest } from '@jest/globals';
import request from 'supertest';

// Set env before importing app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.CLIENT_URL = 'http://localhost:5173';

// Mock mongoose connect to avoid real DB
jest.unstable_mockModule('../config/db.js', () => ({
  default: jest.fn().mockResolvedValue(undefined),
}));

// In-memory stores
const users = [];
const services = [];
const alerts = [];
const incidents = [];

const makeId = () => Math.random().toString(16).slice(2).padEnd(24, 'a').slice(0, 24);

const matchFilter = (doc, filter) => {
  return Object.entries(filter).every(([k, v]) => {
    if (v && typeof v === 'object' && v.$in) return v.$in.includes(doc[k]);
    if (v && typeof v === 'object' && v.$ne) return doc[k] !== v.$ne;
    if (v && typeof v === 'object' && v.$regex) return new RegExp(v.$regex, v.$options).test(doc[k] || '');
    return String(doc[k]) === String(v);
  });
};

const defaults = {
  User: { role: 'responder' },
  Service: { status: 'operational', environment: 'production', description: '', owner: '' },
  Alert: { status: 'new', severity: 'medium', source: 'system', description: '', deduplicationKey: '' },
  Incident: { status: 'open', severity: 'medium', description: '', assignedTo: null, alert: null, resolutionNote: '', activityHistory: [], resolvedAt: null },
};

const makeModel = (store, name) => {
  const applyDefaults = (data) => ({ ...(defaults[name] || {}), ...data });
  const Model = function (data) {
    Object.assign(this, applyDefaults(data));
    this._id = this._id || makeId();
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = new Date();
    this.save = async function () {
      const idx = store.findIndex((d) => String(d._id) === String(this._id));
      const plain = { ...this };
      delete plain.save;
      delete plain.populate;
      delete plain.deleteOne;
      delete plain.matchPassword;
      delete plain.toJSON;
      if (idx >= 0) store[idx] = plain;
      else store.push(plain);
      Object.assign(this, plain);
      return this;
    };
    this.populate = async function () { return this; };
    this.deleteOne = async function () {
      const idx = store.findIndex((d) => String(d._id) === String(this._id));
      if (idx >= 0) store.splice(idx, 1);
    };
  };
  Model.create = async (data) => {
    const doc = new Model(data);
    await doc.save();
    // return a plain-ish object with save/populate
    const stored = store[store.length - 1];
    const wrap = { ...stored };
    wrap.save = async function () {
      const idx = store.findIndex((d) => String(d._id) === String(this._id));
      if (idx >= 0) store[idx] = { ...store[idx], ...this };
      return this;
    };
    wrap.populate = async function () { return this; };
    wrap.deleteOne = async function () {
      const idx = store.findIndex((d) => String(d._id) === String(this._id));
      if (idx >= 0) store.splice(idx, 1);
    };
    return wrap;
  };
  Model.findOne = (filter = {}) => {
    const exec = async () => {
      const found = store.find((d) => matchFilter(d, filter));
      if (!found) return null;
      const wrap = { ...found };
      wrap.save = async function () {
        const idx = store.findIndex((d) => String(d._id) === String(this._id));
        if (idx >= 0) store[idx] = { ...store[idx], ...this };
        return this;
      };
      wrap.populate = async function () { return this; };
      wrap.deleteOne = async function () {
        const idx = store.findIndex((d) => String(d._id) === String(this._id));
        if (idx >= 0) store.splice(idx, 1);
      };
      wrap.matchPassword = async function (pw) {
        // for tests we store plain marker; handled in mock below
        return pw === 'password123' && this._plain === 'password123';
      };
      return wrap;
    };
    const q = { select: () => q, populate: () => q, then: (r, j) => exec().then(r, j) };
    return q;
  };
  Model.findById = (id) => {
    const exec = async () => {
      const found = store.find((d) => String(d._id) === String(id));
      if (!found) return null;
      const wrap = { ...found };
      wrap.save = async function () {
        const idx = store.findIndex((d) => String(d._id) === String(this._id));
        if (idx >= 0) store[idx] = { ...store[idx], ...this };
        return this;
      };
      wrap.populate = async function () { return this; };
      wrap.deleteOne = async function () {
        const idx = store.findIndex((d) => String(d._id) === String(this._id));
        if (idx >= 0) store.splice(idx, 1);
      };
      return wrap;
    };
    const q = { select: () => q, populate: () => q, then: (r, j) => exec().then(r, j) };
    return q;
  };
  Model.find = (filter = {}) => {
    let results = store.filter((d) => matchFilter(d, filter)).map((d) => ({ ...d }));
    const q = {
      populate: () => q,
      sort: (spec = {}) => {
        const key = Object.keys(spec)[0];
        if (key) {
          const dir = spec[key] === -1 ? -1 : 1;
          results = results.sort((a,b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir);
        }
        return q;
      },
      limit: (n) => { results = results.slice(0, n); return q; },
      select: () => q,
      then: (r, j) => Promise.resolve(results).then(r, j),
    };
    return q;
  };
  Model.findByIdAndUpdate = async (id, updates) => {
    const idx = store.findIndex((d) => String(d._id) === String(id));
    if (idx < 0) return null;
    store[idx] = { ...store[idx], ...updates };
    return { ...store[idx] };
  };
  Model.countDocuments = async (filter = {}) => store.filter((d) => matchFilter(d, filter)).length;
  Model.deleteMany = async (filter = {}) => {
    const keep = store.filter((d) => !matchFilter(d, filter));
    store.length = 0;
    store.push(...keep);
  };
  Model.aggregate = async () => [];
  return Model;
};

const UserMock = makeModel(users, 'User');
const ServiceMock = makeModel(services, 'Service');
const AlertMock = makeModel(alerts, 'Alert');
const IncidentMock = makeModel(incidents, 'Incident');

// Override User.create to simulate hashing marker and matchPassword
const origUserCreate = UserMock.create;
UserMock.create = async (data) => {
  const doc = await origUserCreate({ ...data, _plain: data.password });
  doc.matchPassword = async (pw) => pw === data.password;
  // also patch stored
  const stored = users.find((u) => u.email === data.email);
  if (stored) {
    stored._plain = data.password;
  }
  return doc;
};
const origUserFindOne = UserMock.findOne;
UserMock.findOne = (filter = {}) => {
  const q = origUserFindOne(filter);
  const origThen = q.then;
  q.then = (r, j) => origThen((res) => {
    if (res && res._plain) {
      res.matchPassword = async (pw) => pw === res._plain;
    }
    return r(res);
  }, j);
  return q;
};
const origUserFindById = UserMock.findById;
UserMock.findById = (id) => {
  const q = origUserFindById(id);
  const origThen = q.then;
  q.then = (r, j) => origThen((res) => {
    if (res) res.matchPassword = async (pw) => pw === res._plain;
    return r(res);
  }, j);
  return q;
};

jest.unstable_mockModule('../models/User.js', () => ({ default: UserMock }));
jest.unstable_mockModule('../models/Service.js', () => ({ default: ServiceMock }));
jest.unstable_mockModule('../models/Alert.js', () => ({ default: AlertMock }));
jest.unstable_mockModule('../models/Incident.js', () => ({ default: IncidentMock }));

const { default: app } = await import('../server.js');

describe('PulseOps Lite API', () => {
  let token;
  let serviceId;
  let alertId;
  let incidentId;

  test('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('registers a user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Admin User', email: 'admin@test.com', password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('responder'); // public registration
    token = res.body.data.token;
  });

  test('rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Admin2', email: 'admin@test.com', password: 'password123' });
    expect(res.status).toBe(409);
  });

  test('rejects invalid login', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('logs in successfully', async () => {
    // promote stored user to admin for service creation tests
    const stored = users.find((u) => u.email === 'admin@test.com');
    stored.role = 'admin';
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    expect(res.status).toBe(200);
    token = res.body.data.token;
  });

  test('rejects protected route without token', async () => {
    const res = await request(app).get('/api/services');
    expect(res.status).toBe(401);
  });

  test('creates a service (admin)', async () => {
    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Payments API', environment: 'production', status: 'operational' });
    expect(res.status).toBe(201);
    serviceId = res.body.data.service._id;
  });

  test('updates a service (admin)', async () => {
    const res = await request(app)
      .put(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'degraded' });
    expect(res.status).toBe(200);
    expect(res.body.data.service.status).toBe('degraded');
  });

  test('rejects service update with invalid data', async () => {
    const res = await request(app)
      .put(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'invalid-status' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for missing service', async () => {
    const res = await request(app)
      .get('/api/services/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  test('creates an alert', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'High CPU', severity: 'critical', service: serviceId, deduplicationKey: 'cpu-1' });
    expect(res.status).toBe(201);
    expect(res.body.data.deduplicated).toBe(false);
    alertId = res.body.data.alert._id;
  });

  test('deduplicates repeated alert', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'High CPU', severity: 'critical', service: serviceId, deduplicationKey: 'cpu-1' });
    expect(res.status).toBe(200);
    expect(res.body.data.deduplicated).toBe(true);
  });

  test('rejects invalid alert payload', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'X' }); // missing service, title too short
    expect(res.status).toBe(400);
  });

  test('creates an incident', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Checkout failing', severity: 'high', service: serviceId, alert: alertId });
    expect(res.status).toBe(201);
    incidentId = res.body.data.incident._id;
  });

  test('registers a responder for assignment', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Responder One', email: 'responder@test.com', password: 'password123' });
    expect(res.status).toBe(201);
  });

  test('assigns an incident to a responder', async () => {
    const responder = users.find((u) => u.email === 'responder@test.com');
    const res = await request(app)
      .patch(`/api/incidents/${incidentId}/assign`)
      .set('Authorization', `Bearer ${token}`)
      .send({ assignedTo: responder._id });
    expect(res.status).toBe(200);
    expect(String(res.body.data.incident.assignedTo)).toBe(String(responder._id));
  });

  test('acknowledges then resolves incident', async () => {
    const ack = await request(app)
      .patch(`/api/incidents/${incidentId}/acknowledge`)
      .set('Authorization', `Bearer ${token}`)
      .send({ note: 'Investigating' });
    expect(ack.status).toBe(200);
    expect(ack.body.data.incident.status).toBe('acknowledged');

    const res = await request(app)
      .patch(`/api/incidents/${incidentId}/resolve`)
      .set('Authorization', `Bearer ${token}`)
      .send({ resolutionNote: 'Fixed config' });
    expect(res.status).toBe(200);
    expect(res.body.data.incident.status).toBe('resolved');
  });

  test('rejects invalid status transition', async () => {
    const res = await request(app)
      .patch(`/api/incidents/${incidentId}/acknowledge`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(400);
  });

  test('dashboard returns stats', async () => {
    const res = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.stats).toBeDefined();
    expect(res.body.data.stats.totalIncidents).toBeGreaterThanOrEqual(1);
  });

  test('rejects invalid MongoDB ObjectId', async () => {
    const res = await request(app)
      .get('/api/incidents/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  test('returns 404 for missing incident', async () => {
    const res = await request(app)
      .get('/api/incidents/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  test('rejects deleting a service with unresolved incidents', async () => {
    const svc = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Blocked Service', environment: 'production' });
    expect(svc.status).toBe(201);
    const inc = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Active outage', severity: 'critical', service: svc.body.data.service._id });
    expect(inc.status).toBe(201);

    const res = await request(app)
      .delete(`/api/services/${svc.body.data.service._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
  });

  test('deletes a service without active incidents', async () => {
    const res = await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});
