import jwt from 'jsonwebtoken';

export const authMiddleware = (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token, extra] = authorization.trim().split(/\s+/);

  if (scheme !== 'Bearer' || !token || extra) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof decoded.userId !== 'string') {
      return res.status(401).json({ error: 'Your session is invalid. Please sign in again.' });
    }
    req.userId = decoded.userId;
    next();
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    res.status(401).json({
      error: expired
        ? 'Your session has expired. Please sign in again.'
        : 'Your session is invalid. Please sign in again.'
    });
  }
};
