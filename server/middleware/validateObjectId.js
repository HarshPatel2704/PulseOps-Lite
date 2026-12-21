import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.isValidObjectId(value)) {
    return next(new ApiError(400, `Invalid ${paramName}: ${value}`));
  }
  next();
};

export default validateObjectId;
