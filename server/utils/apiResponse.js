/**
 * Flexible & robust API Response utilities supporting both (res, statusCode, message, data)
 * and (res, message, data, statusCode) signatures.
 */
export const successResponse = (res, arg2 = 'Success', arg3 = null, arg4 = 200) => {
  let statusCode = 200;
  let message = 'Success';
  let data = null;

  if (typeof arg2 === 'number') {
    statusCode = arg2;
    message = typeof arg3 === 'string' ? arg3 : 'Success';
    data = arg4 !== 200 ? arg4 : (typeof arg3 !== 'string' ? arg3 : null);
  } else {
    message = String(arg2 || 'Success');
    data = arg3;
    statusCode = typeof arg4 === 'number' ? arg4 : 200;
  }

  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const errorResponse = (res, arg2 = 'An error occurred', arg3 = 500, arg4 = null) => {
  let statusCode = 500;
  let message = 'An error occurred';
  let errors = null;

  if (typeof arg2 === 'number') {
    statusCode = arg2;
    message = typeof arg3 === 'string' ? arg3 : 'An error occurred';
    errors = arg4;
  } else {
    message = String(arg2 || 'An error occurred');
    if (typeof arg3 === 'number') {
      statusCode = arg3;
      errors = arg4;
    } else {
      errors = arg3;
      statusCode = typeof arg4 === 'number' ? arg4 : 500;
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

export const paginatedResponse = (res, message = 'Success', data = [], total = 0, page = 1, limit = 20) => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
};
