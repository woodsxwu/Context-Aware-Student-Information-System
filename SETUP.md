# Student Information System - Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

**Option A: Local PostgreSQL**
```bash
# Create database
createdb sis_dev

# Set up environment variables
cp packages/database/.env.example packages/database/.env
# Edit packages/database/.env and update DATABASE_URL
```

**Option B: Docker PostgreSQL**
```bash
# Start PostgreSQL with docker-compose
docker-compose up -d postgres

# The DATABASE_URL is already configured in docker-compose.yml
```

### 3. Environment Configuration

**API Environment (.env)**
```bash
cp apps/api/.env.example apps/api/.env
```

Edit `apps/api/.env`:
```env
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# Database - use one of these:
# Local: postgresql://user:password@localhost:5432/sis_dev
# Docker: postgresql://sisuser:sispass@localhost:5432/sisdb
DATABASE_URL=postgresql://sisuser:sispass@localhost:5432/sisdb

# JWT Secret - generate a secure random string
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h

# OpenRouter API Key (for AI features)
OPENAI_API_KEY=your-openrouter-api-key-here
OPENAI_MODEL=gpt-4
```

**Web Environment (.env.local)**
```bash
cp apps/web/.env.example apps/web/.env.local
```

Edit `apps/web/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 4. Database Migration & Seeding

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

### 5. Start Development Servers

```bash
# Start both API and Web servers
npm run dev

# Or start individually:
npm run api:dev  # API on http://localhost:3001
npm run web:dev  # Web on http://localhost:3000
```

## 📝 Default Login Credentials

After seeding, you can login with:

**Admin Account:**
- Email: `admin@school.edu`
- Password: `admin123`

**Teacher Account:**
- Email: `sarah.johnson@school.edu`
- Password: `teacher123`

**Educational Assistant:**
- Email: `mike.davis@school.edu`
- Password: `teacher123`

## 🔑 Getting OpenRouter API Key (for AI Features)

1. Go to https://openrouter.ai/
2. Sign up for an account
3. Navigate to Keys section
4. Create a new API key
5. Add it to your `.env` file as `OPENAI_API_KEY`

Note: OpenRouter provides access to various AI models including GPT-4. You'll need to add credits to your account.

## 📁 Project Structure

```
apps/
  ├── api/          # Express.js backend API
  └── web/          # Next.js frontend
packages/
  ├── database/     # Prisma schema and migrations
  ├── shared/       # Shared types and utilities
  └── ui/           # Shared UI components
```

## 🛠️ Available Scripts

```bash
# Development
npm run dev              # Start all services in development
npm run api:dev          # Start API only
npm run web:dev          # Start web only

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed database with sample data
npm run db:studio        # Open Prisma Studio (DB GUI)

# Build
npm run build            # Build all packages
npm run lint             # Lint all packages
npm run test             # Run tests
```

## 🎯 Features Implemented

### Core Features
✅ User authentication (JWT-based)
✅ Role-based access control (Admin, Teacher, EA, Counselor, Principal)
✅ Student profile management
✅ Incident reporting and tracking
✅ Engagement strategy management
✅ AI-powered strategy generation
✅ Incident pattern analysis
✅ Analytics dashboard

### API Endpoints

**Authentication:**
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/change-password` - Change password

**Students:**
- `GET /api/students` - List students (with filters)
- `GET /api/students/:id` - Get student detail
- `POST /api/students` - Create student (admin only)
- `PUT /api/students/:id` - Update student
- `POST /api/students/:id/assignments` - Assign staff to student

**Incidents:**
- `GET /api/incidents` - List incidents
- `GET /api/incidents/:id` - Get incident detail
- `POST /api/incidents` - Report new incident
- `PUT /api/incidents/:id` - Update incident

**Strategies:**
- `GET /api/strategies` - List strategies
- `GET /api/strategies/:id` - Get strategy detail
- `POST /api/strategies` - Create strategy
- `PUT /api/strategies/:id` - Update strategy
- `PUT /api/strategies/:id/effectiveness` - Update effectiveness

**AI:**
- `POST /api/ai/strategy/generate` - Generate AI strategy
- `POST /api/ai/incidents/analyze` - Analyze incident patterns

**Analytics:**
- `GET /api/analytics/dashboard` - Dashboard overview
- `GET /api/analytics/incidents` - Incident analytics
- `GET /api/analytics/strategies` - Strategy analytics

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Request rate limiting
- CORS configuration
- Helmet security headers
- Input validation with express-validator
- SQL injection protection (Prisma ORM)

## 🐛 Troubleshooting

**Database connection issues:**
```bash
# Check if PostgreSQL is running
pg_isready

# Check connection string
echo $DATABASE_URL
```

**Port already in use:**
```bash
# Kill process on port 3001
lsof -ti:3001 | xargs kill -9

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

**Prisma client issues:**
```bash
# Regenerate Prisma client
npm run db:generate

# Reset database (warning: deletes all data)
cd packages/database
npx prisma migrate reset
```

## 📚 Next Steps

1. Customize the student profile fields
2. Add file upload for documents
3. Implement email notifications
4. Add more analytics visualizations
5. Create mobile-responsive incident forms
6. Add export functionality (PDF reports)
7. Implement audit logging UI
8. Add real-time notifications (WebSocket)

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

This project is for educational purposes.
