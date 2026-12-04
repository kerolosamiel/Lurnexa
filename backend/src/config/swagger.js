const swaggerJsdoc = require('swagger-jsdoc');
const { env } = require('./env');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'Lurnexa Dental Store API',
    version: '1.0.0',
    description:
      'REST API documentation and contract for Lurnexa Dental Supplies e-commerce platform (JavaScript / Express / Prisma / SQL Server).',
  },
  servers: [
    {
      url: `http://localhost:${env.PORT || 4000}`,
      description: 'Local development server',
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'accessToken',
        description: 'httpOnly, Secure, SameSite cookie containing JWT access token (15m)',
      },
      refreshCookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'refreshToken',
        description: 'httpOnly, Secure, SameSite cookie containing JWT refresh token (7d)',
      },
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { nullable: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          errors: { nullable: true, example: null },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          data: { nullable: true, example: null },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            nullable: true,
            example: [{ field: 'email', message: 'Invalid email address' }],
          },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          pageSize: { type: 'integer', example: 12 },
          total: { type: 'integer', example: 48 },
          totalPages: { type: 'integer', example: 4 },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API and SQL Server database health',
        responses: {
          200: {
            description: 'API and database are healthy',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    status: 'ok',
                    database: 'connected',
                  },
                  message: 'Service and database are healthy',
                  errors: null,
                },
              },
            },
          },
          500: {
            description: 'Database connection error',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                name: 'Kerolos Amiel',
                email: 'kerolos@example.com',
                password: 'StrongPassword@123',
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Customer registered successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 1,
                      firstName: 'Kerolos',
                      lastName: 'Amiel',
                      fullName: 'Kerolos Amiel',
                      email: 'kerolos@example.com',
                      role: 'Customer',
                      isActive: true,
                    },
                  },
                  message: 'Account registered successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'Email already exists',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email and password (sets httpOnly cookies)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                email: 'owner@lurnexa.local',
                password: 'ChangeMe@123',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Authenticated successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 1,
                      firstName: 'Store',
                      lastName: 'Owner',
                      email: 'owner@lurnexa.local',
                      role: 'StoreOwner',
                    },
                  },
                  message: 'Login successful',
                  errors: null,
                },
              },
            },
          },
          401: {
            description: 'Invalid credentials or inactive account',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          429: {
            description: 'Too many login attempts',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and issue new auth cookies',
        responses: {
          200: {
            description: 'Tokens rotated successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 1,
                      firstName: 'Store',
                      lastName: 'Owner',
                      email: 'owner@lurnexa.local',
                      role: 'StoreOwner',
                    },
                  },
                  message: 'Token refreshed successfully',
                  errors: null,
                },
              },
            },
          },
          401: {
            description: 'Missing, invalid, or expired refresh token',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout and clear authentication cookies',
        responses: {
          200: {
            description: 'Logged out successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: null,
                  message: 'Logged out successfully',
                  errors: null,
                },
              },
            },
          },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset token without user enumeration',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'doctor@lurnexa.test' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Neutral confirmation response',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: { resetToken: 'sample-reset-token' },
                  message:
                    'If an account with that email exists, a password reset link has been sent',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset user password using a single-use non-expired token and revoke sessions',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token', 'password'],
                properties: {
                  token: { type: 'string', example: 'reset-token-hex' },
                  password: { type: 'string', format: 'password', example: 'NewPassword456' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password reset successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: null,
                  message: 'Password has been reset successfully. Please sign in again.',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Invalid, expired, or already used reset token or validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current authenticated user with role',
        security: [{ cookieAuth: [] }],
        responses: {
          200: {
            description: 'Current user profile and role',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 1,
                      firstName: 'Kerolos',
                      lastName: 'Amiel',
                      fullName: 'Kerolos Amiel',
                      email: 'kerolos@example.com',
                      role: 'Customer',
                      isActive: true,
                    },
                  },
                  message: 'Current user fetched successfully',
                  errors: null,
                },
              },
            },
          },
          401: {
            description: 'Unauthenticated or invalid/expired token',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/emails/preview': {
      get: {
        tags: ['Emails'],
        summary: 'Get sandbox/dev email previews (non-production)',
        parameters: [
          {
            in: 'query',
            name: 'format',
            schema: {
              type: 'string',
              enum: ['json', 'html'],
            },
            description: 'Return JSON payload or raw HTML of the latest email preview',
          },
        ],
        responses: {
          200: {
            description: 'Email previews retrieved successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    previews: [],
                    latest: null,
                  },
                  message: 'Email previews fetched successfully',
                  errors: null,
                },
              },
              'text/html': {
                schema: {
                  type: 'string',
                },
              },
            },
          },
          404: {
            description: 'Email preview is disabled in production',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Emails'],
        summary: 'Render a sandbox/dev email preview with base layout (non-production)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                to: 'doctor@lurnexa.test',
                subject: 'Welcome to Lurnexa',
                heading: 'Account Confirmation',
                message: 'Your Lurnexa account has been created.',
                ctaLabel: 'Explore Catalog',
                ctaUrl: 'https://lurnexa.test/catalog',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Email preview rendered successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    id: 'preview_123',
                    mode: 'sandbox-preview',
                    previewHtml: '<!DOCTYPE html>...',
                  },
                  message: 'Email preview rendered successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Email preview is disabled in production',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/users/me': {
      patch: {
        tags: ['Users'],
        summary: 'Update authenticated user profile fields (firstName, lastName, email)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'Kerolos' },
                  lastName: { type: 'string', nullable: true, example: 'Amiel' },
                  email: { type: 'string', format: 'email', example: 'kerolos@lurnexa.test' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Profile updated successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 1,
                      firstName: 'Kerolos',
                      lastName: 'Amiel',
                      name: 'Kerolos Amiel',
                      email: 'kerolos@lurnexa.test',
                      role: 'Customer',
                    },
                  },
                  message: 'Profile updated successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'Email is already in use',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/users/me/password': {
      patch: {
        tags: ['Users'],
        summary: 'Change authenticated user password after verifying current password',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: {
                    type: 'string',
                    format: 'password',
                    example: 'OldPassword123',
                  },
                  newPassword: { type: 'string', format: 'password', example: 'NewPassword456' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password changed successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: null,
                  message: 'Password changed successfully. Please sign in again.',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Current password is incorrect or validation failed',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Admin Users'],
        summary:
          'List users with search, role filter, active filter, and pagination (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { in: 'query', name: 'search', schema: { type: 'string' }, example: 'doctor' },
          { in: 'query', name: 'role', schema: { type: 'string' }, example: 'Customer' },
          { in: 'query', name: 'isActive', schema: { type: 'boolean' }, example: true },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Paginated users list',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    users: [
                      {
                        id: 1,
                        firstName: 'Kerolos',
                        lastName: 'Samiel',
                        fullName: 'Kerolos Samiel',
                        email: 'doctor@lurnexa.test',
                        role: 'StoreOwner',
                        roleId: 2,
                        isActive: true,
                      },
                    ],
                    pagination: {
                      page: 1,
                      limit: 10,
                      total: 1,
                      totalPages: 1,
                    },
                  },
                  message: 'Users fetched successfully',
                  errors: null,
                },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
      post: {
        tags: ['Admin Users'],
        summary:
          'Create a staff user (StoreOwner or OrdersAdmin) and email temporary password (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'role'],
                properties: {
                  firstName: { type: 'string', example: 'Ebrahim' },
                  lastName: { type: 'string', nullable: true, example: 'Mahmoud' },
                  name: { type: 'string', example: 'Ebrahim Mahmoud' },
                  email: { type: 'string', format: 'email', example: 'ebrahim.staff@lurnexa.test' },
                  role: {
                    type: 'string',
                    enum: ['StoreOwner', 'OrdersAdmin'],
                    example: 'OrdersAdmin',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Staff user created and temporary password email sent',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 5,
                      firstName: 'Ebrahim',
                      lastName: 'Mahmoud',
                      fullName: 'Ebrahim Mahmoud',
                      email: 'ebrahim.staff@lurnexa.test',
                      role: 'OrdersAdmin',
                      roleId: 3,
                      isActive: true,
                    },
                    temporaryPassword: 'Lnx#Sample9A',
                  },
                  message: 'Staff user created successfully and temporary password email sent',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Validation failed (invalid role or missing fields)',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'Email is already registered',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/admin/users/{id}': {
      patch: {
        tags: ['Admin Users'],
        summary:
          'Update user profile fields (firstName, lastName, email) or role (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', example: 2 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  firstName: { type: 'string', example: 'Mariam' },
                  lastName: { type: 'string', nullable: true, example: 'Adel' },
                  email: { type: 'string', format: 'email', example: 'mariam.staff@lurnexa.test' },
                  role: {
                    type: 'string',
                    enum: ['Customer', 'StoreOwner', 'OrdersAdmin'],
                    example: 'OrdersAdmin',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'User updated successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 2,
                      firstName: 'Mariam',
                      lastName: 'Adel',
                      fullName: 'Mariam Adel',
                      email: 'mariam.staff@lurnexa.test',
                      role: 'OrdersAdmin',
                      roleId: 3,
                      isActive: true,
                    },
                  },
                  message: 'User updated successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description:
              'Validation failed, self role change attempted, or last StoreOwner demotion attempted',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'User not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'Email is already registered',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/admin/users/{id}/status': {
      patch: {
        tags: ['Admin Users'],
        summary:
          'Activate or deactivate a user and revoke active sessions on deactivation (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', example: 2 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['isActive'],
                properties: {
                  isActive: { type: 'boolean', example: false },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'User status updated successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    user: {
                      id: 2,
                      firstName: 'Mariam',
                      lastName: 'Adel',
                      fullName: 'Mariam Adel',
                      email: 'mariam.staff@lurnexa.test',
                      role: 'OrdersAdmin',
                      roleId: 3,
                      isActive: false,
                    },
                  },
                  message: 'User deactivated and active sessions revoked',
                  errors: null,
                },
              },
            },
          },
          400: {
            description:
              'Validation failed, self deactivation attempted, or last StoreOwner deactivation attempted',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'User not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/admin/users/{id}/reset-password': {
      post: {
        tags: ['Admin Users'],
        summary: 'Trigger a password reset email for a specific user (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', example: 2 },
          },
        ],
        responses: {
          200: {
            description: 'Password reset email sent successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    userId: 2,
                    email: 'user@lurnexa.test',
                    resetToken: 'sample-reset-token',
                  },
                  message: 'Password reset email sent successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Invalid user ID parameter',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'User not found',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/admin/categories': {
      get: {
        tags: ['Admin Categories'],
        summary:
          'List all categories including inactive ones with filters and pagination (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { in: 'query', name: 'search', schema: { type: 'string' } },
          { in: 'query', name: 'isActive', schema: { type: 'boolean' } },
          { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
          { in: 'query', name: 'limit', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'Admin categories list' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
        },
      },
      post: {
        tags: ['Admin Categories'],
        summary: 'Create a new category with optional image upload (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['categoryName'],
                properties: {
                  categoryName: { type: 'string', example: 'Endodontics' },
                  description: { type: 'string', nullable: true, example: 'Root canal supplies' },
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'Upload image file (jpg, jpeg, png, webp - max 5MB)',
                  },
                  imageUrl: { type: 'string', nullable: true },
                  isActive: { type: 'boolean', example: true },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                required: ['categoryName'],
                properties: {
                  categoryName: { type: 'string', example: 'Endodontics' },
                  description: { type: 'string', nullable: true, example: 'Root canal supplies' },
                  imageUrl: { type: 'string', nullable: true, example: null },
                  isActive: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Category created successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          409: { description: 'Category name already exists' },
        },
      },
    },
    '/admin/categories/{id}': {
      patch: {
        tags: ['Admin Categories'],
        summary: 'Update an existing category with optional image upload (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', example: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  categoryName: { type: 'string', example: 'Restorative Updated' },
                  description: { type: 'string', nullable: true },
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'Upload new image file (jpg, jpeg, png, webp - max 5MB)',
                  },
                  imageUrl: { type: 'string', nullable: true },
                  isActive: { type: 'boolean', example: false },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  categoryName: { type: 'string', example: 'Restorative Updated' },
                  description: { type: 'string', nullable: true },
                  imageUrl: { type: 'string', nullable: true },
                  isActive: { type: 'boolean', example: false },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Category updated successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          404: { description: 'Category not found' },
          409: { description: 'Category name already exists' },
        },
      },
    },
    '/admin/brands': {
      post: {
        tags: ['Admin Brands'],
        summary: 'Create a new brand (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['brandName'],
                properties: {
                  brandName: { type: 'string', example: 'Dentsply Sirona' },
                  description: {
                    type: 'string',
                    nullable: true,
                    example: 'Dental equipment and consumables',
                  },
                  logoUrl: { type: 'string', nullable: true, example: null },
                  isActive: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Brand created successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          409: { description: 'Brand name already exists' },
        },
      },
    },
    '/admin/brands/{id}': {
      patch: {
        tags: ['Admin Brands'],
        summary: 'Update an existing brand (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'integer', example: 1 } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  brandName: { type: 'string', example: '3M Oral Care' },
                  description: { type: 'string', nullable: true },
                  logoUrl: { type: 'string', nullable: true },
                  isActive: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Brand updated successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          404: { description: 'Brand not found' },
          409: { description: 'Brand name already exists' },
        },
      },
      delete: {
        tags: ['Admin Brands'],
        summary: 'Soft-delete (deactivate) a brand (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'integer', example: 1 } },
        ],
        responses: {
          200: { description: 'Brand deactivated successfully' },
          400: { description: 'Invalid brand ID' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          404: { description: 'Brand not found' },
        },
      },
    },
    '/admin/products': {
      get: {
        tags: ['Admin Products'],
        summary:
          'List all products including inactive with category, brand, active, lowStock, search, and pagination (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          { in: 'query', name: 'category', schema: { type: 'string' } },
          { in: 'query', name: 'brand', schema: { type: 'string' } },
          { in: 'query', name: 'active', schema: { type: 'boolean' } },
          { in: 'query', name: 'lowStock', schema: { type: 'boolean' } },
          { in: 'query', name: 'q', schema: { type: 'string' } },
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: 'Admin products list fetched successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
        },
      },
      post: {
        tags: ['Admin Products'],
        summary: 'Create a product with initial stock inside a transaction (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['productName', 'sku', 'price', 'categoryId', 'brandId'],
                properties: {
                  productName: { type: 'string', example: 'Composite Kit Pro' },
                  sku: { type: 'string', example: 'DEN-CMP-001' },
                  description: { type: 'string', nullable: true },
                  price: { type: 'number', minimum: 0.01, example: 149.99 },
                  categoryId: { type: 'integer', example: 1 },
                  brandId: { type: 'integer', example: 1 },
                  isActive: { type: 'boolean', example: true },
                  inventoryId: { type: 'integer', example: 1 },
                  quantityInStock: { type: 'integer', minimum: 0, example: 25 },
                  reorderLevel: { type: 'integer', minimum: 0, example: 5 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Product created successfully' },
          400: { description: 'Validation failed' },
          401: { description: 'Authentication required' },
          403: { description: 'Forbidden: StoreOwner role required' },
          404: { description: 'Category, Brand, or Inventory not found' },
          409: { description: 'Product SKU already exists' },
        },
      },
    },
    '/roles': {
      get: {
        tags: ['Roles'],
        summary: 'Get staff roles lookup for the staff form (StoreOwner only)',
        security: [{ cookieAuth: [] }, { bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'scope',
            schema: { type: 'string', enum: ['staff', 'all'], default: 'staff' },
            description: 'Return staff roles by default or all roles when set to all',
          },
          {
            in: 'query',
            name: 'includeCustomer',
            schema: { type: 'boolean', default: false },
            description: 'Include Customer role if true',
          },
        ],
        responses: {
          200: {
            description: 'Roles fetched successfully',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    roles: [
                      {
                        id: 1,
                        roleName: 'StoreOwner',
                        name: 'StoreOwner',
                        label: 'Store Owner',
                        description:
                          'Full store administration, staff management, and store settings access',
                      },
                      {
                        id: 2,
                        roleName: 'OrdersAdmin',
                        name: 'OrdersAdmin',
                        label: 'Orders Admin',
                        description:
                          'Order processing, fulfillment, and order status management access',
                      },
                    ],
                  },
                  message: 'Roles fetched successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Invalid query parameters',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Authentication required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          403: {
            description: 'Forbidden: StoreOwner role required',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List active public categories',
        responses: {
          200: {
            description: 'Active categories list',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    categories: [
                      {
                        id: 1,
                        categoryName: 'Dental Instruments',
                        slug: 'dental-instruments',
                        description: 'Surgical and diagnostic dental tools',
                        imageUrl: null,
                        isActive: true,
                      },
                    ],
                  },
                  message: 'Categories fetched successfully',
                  errors: null,
                },
              },
            },
          },
        },
      },
    },
    '/categories/{slug}': {
      get: {
        tags: ['Categories'],
        summary: 'Get an active public category by slug or ID',
        parameters: [
          {
            in: 'path',
            name: 'slug',
            required: true,
            schema: { type: 'string', example: 'dental-instruments' },
          },
        ],
        responses: {
          200: {
            description: 'Category details',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    category: {
                      id: 1,
                      categoryName: 'Dental Instruments',
                      slug: 'dental-instruments',
                      description: 'Surgical and diagnostic dental tools',
                      imageUrl: null,
                      isActive: true,
                    },
                  },
                  message: 'Category fetched successfully',
                  errors: null,
                },
              },
            },
          },
          400: {
            description: 'Invalid slug format',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Category not found or inactive',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/brands': {
      get: {
        tags: ['Brands'],
        summary: 'List all active public brands',
        responses: {
          200: { description: 'Active brands fetched successfully' },
        },
      },
    },
    '/brands/{id}': {
      get: {
        tags: ['Brands'],
        summary: 'Get an active public brand by ID',
        parameters: [
          { in: 'path', name: 'id', required: true, schema: { type: 'integer', example: 1 } },
        ],
        responses: {
          200: { description: 'Brand fetched successfully' },
          400: { description: 'Invalid brand ID' },
          404: { description: 'Brand not found or inactive' },
        },
      },
    },
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'List active public products with filtering, search, sorting, and pagination',
        parameters: [
          { in: 'query', name: 'category', schema: { type: 'string' } },
          { in: 'query', name: 'brand', schema: { type: 'string' } },
          { in: 'query', name: 'minPrice', schema: { type: 'number', minimum: 0 } },
          { in: 'query', name: 'maxPrice', schema: { type: 'number', minimum: 0 } },
          { in: 'query', name: 'inStock', schema: { type: 'boolean' } },
          { in: 'query', name: 'q', schema: { type: 'string' } },
          {
            in: 'query',
            name: 'sort',
            schema: {
              type: 'string',
              enum: ['price_asc', 'price_desc', 'newest', 'name'],
              default: 'newest',
            },
          },
          { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          200: { description: 'Active products list with pagination metadata' },
          400: { description: 'Validation failed' },
        },
      },
    },
    '/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get active public product details by ID',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', minimum: 1, example: 1 },
          },
        ],
        responses: {
          200: { description: 'Product details fetched successfully' },
          400: { description: 'Validation failed' },
          404: { description: 'Product not found or inactive' },
        },
      },
    },
    '/products/{id}/related': {
      get: {
        tags: ['Products'],
        summary: 'Get active related products in the same category excluding the product itself',
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer', minimum: 1, example: 1 },
          },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
          },
        ],
        responses: {
          200: { description: 'Related products fetched successfully' },
          400: { description: 'Validation failed' },
          404: { description: 'Product not found or inactive' },
        },
      },
    },
    '/products/featured': {
      get: {
        tags: ['Products'],
        summary: 'Get featured active products for the Home page',
        parameters: [
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
          },
        ],
        responses: {
          200: { description: 'Featured products fetched successfully' },
          400: { description: 'Validation failed' },
        },
      },
    },
    '/products/new': {
      get: {
        tags: ['Products'],
        summary: 'Get newest active products for the Home page',
        parameters: [
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 20, default: 8 },
          },
        ],
        responses: {
          200: { description: 'New products fetched successfully' },
          400: { description: 'Validation failed' },
        },
      },
    },
    '/orders': {
      post: {
        tags: ['Orders & Billing'],
        summary: 'Place an order (Cash on Delivery)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              example: {
                addressId: 1,
                paymentMethodId: 1,
                couponCode: 'DENTAL10',
                notes: 'Deliver before 4 PM',
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Order created with invoice (14% tax)',
            content: {
              'application/json': {
                example: {
                  success: true,
                  data: {
                    orderId: 10,
                    orderNumber: 10010,
                    status: 'Pending',
                    invoice: {
                      invoiceNumber: 20010,
                      subtotal: '1450.00',
                      discountAmount: '0.00',
                      shippingCost: '50.00',
                      taxRate: '14.00',
                      taxAmount: '210.00',
                      totalAmount: '1710.00',
                      invoiceStatus: 'Unpaid',
                    },
                  },
                  message: 'Order placed successfully',
                  errors: null,
                },
              },
            },
          },
        },
      },
    },
  },
};

const options = {
  definition: swaggerDefinition,
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
