const express = require('express');
const path = require('node:path');
const cors = require('cors');
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const { applyCoreMiddlewares, notFoundHandler } = require('./middlewares/coreMiddlewares');
const errorHandler = require('./middlewares/errorHandler');
const healthRoutes = require('./routes/health.routes');
const swaggerUi = require('swagger-ui-express');
const { swaggerSpec } = require('./config/swagger');
const authRoutes = require('./routes/auth.routes');
const emailRoutes = require('./routes/email.routes');
const userRoutes = require('./routes/user.routes');
const adminUserRoutes = require('./routes/adminUser.routes');
const adminCategoryRoutes = require('./routes/adminCategory.routes');
const roleRoutes = require('./routes/role.routes');
const categoryRoutes = require('./routes/category.routes');
const brandRoutes = require('./routes/brand.routes');
const adminBrandRoutes = require('./routes/adminBrand.routes');
const productRoutes = require('./routes/product.routes');
const adminProductRoutes = require('./routes/adminProduct.routes');

const app = express();

app.use(express.json());

applyCoreMiddlewares(app);
app.use(healthRoutes);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
app.get('/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (Supertest, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      // If CORS_ORIGIN is not set, allow origin; otherwise match allowed list
      if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);

app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
app.use('/auth', authRoutes);
app.use('/emails', emailRoutes);
app.use('/users', userRoutes);
app.use('/admin', adminUserRoutes);
app.use('/admin', adminCategoryRoutes);
app.use('/roles', roleRoutes);
app.use('/categories', categoryRoutes);
app.use('/brands', brandRoutes);
app.use('/admin', adminBrandRoutes);
app.use('/products', productRoutes);
app.use('/admin', adminProductRoutes);

// routes mount point
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
