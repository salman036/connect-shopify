// Global error handler middleware
const errorHandler = (err, req, res, next) => {
    // Log error for debugging
    console.error('❌ Error:', err.message);
    console.error(err.stack);

    // Get status code
    let statusCode = res.statusCode === 200 ? 500 : res.statusCode;

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
    }

    if (err.name === 'CastError') {
        statusCode = 400;
        err.message = 'Invalid ID format';
    }

    if (err.code === 11000) {
        statusCode = 400;
        err.message = 'Duplicate entry found';
    }

    // Send error response
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Server Error',
        // Show stack trace only in development
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
};

// 404 handler - for routes that don't exist
const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`
    });
};

module.exports = { errorHandler, notFound };
