# Context-Aware Student Information System

A comprehensive educational management platform that combines student tracking, incident management, and AI-powered engagement strategies to support special education and inclusive learning environments.

## 🏗️ Architecture

This is a monorepo built with Turbo that includes:

- **Frontend** (`@sis/web`): Next.js 15 with TypeScript and Tailwind CSS
- **API** (`@sis/api`): Express.js REST API with OpenRouter AI integration
- **Database** (`@sis/database`): Prisma ORM with PostgreSQL
- **Shared** (`@sis/shared`): Common types and utilities
- **UI** (`@sis/ui`): Reusable UI components

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm 8+
- PostgreSQL database
- OpenRouter API key

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd Context-Aware-Student-Information-System
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp apps/api/.env.example apps/api/.env
   ```
   
   Update the `.env` file with your:
   - Database connection string
   - OpenRouter API key
   - JWT secret

3. **Set up the database:**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. **Start development servers:**
   ```bash
   npm run dev
   ```

This will start:
- Frontend: http://localhost:3000
- API: http://localhost:3001
- Database Studio: Access via `npm run db:studio`

## 🌟 Features

### Core Functionality
- **Student Management**: Comprehensive student profiles with IEP goals and accommodations
- **Incident Tracking**: Document and analyze behavioral incidents with context
- **Strategy Management**: Create and track engagement strategies effectiveness
- **AI Integration**: Generate personalized strategies using OpenRouter AI models
- **Analytics Dashboard**: Visualize trends and patterns in student data

### AI-Powered Features
- Automated engagement strategy generation
- Incident pattern analysis
- Personalized recommendations based on student history
- Context-aware suggestions for educators

## 📱 User Interface

The web interface provides:
- **Dashboard**: Overview of students, incidents, and AI insights
- **Student Profiles**: Detailed view with history and strategies  
- **Incident Reports**: Easy-to-use incident logging and tracking
- **AI Tools**: Generate strategies and analyze patterns
- **Analytics**: Data visualization and reporting tools

## 🔧 Development

### Available Scripts

```bash
# Development
npm run dev              # Start all services in development mode
npm run api:dev          # Start only the API server
npm run web:dev          # Start only the web frontend

# Building
npm run build            # Build all packages
npm run clean            # Clean all build outputs

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed database with sample data
npm run db:studio        # Open Prisma Studio

# Testing & Quality
npm run test             # Run all tests
npm run lint             # Lint all packages
```

### Project Structure

```
apps/
├── api/           # Express.js API server
├── web/           # Next.js frontend application
packages/
├── database/      # Prisma schema and migrations
├── shared/        # Shared types and utilities
└── ui/           # Reusable UI components
```

## 🤖 AI Integration

The system uses OpenRouter to access various AI models for:

- **Strategy Generation**: Creates personalized engagement strategies
- **Pattern Analysis**: Identifies trends in incident data
- **Recommendations**: Suggests interventions based on student context

### Supported AI Features

1. **Engagement Strategy Generation**
   - POST `/api/ai/strategies/generate`
   - Analyzes student profile and incident history
   - Generates evidence-based intervention strategies

2. **Incident Pattern Analysis**  
   - POST `/api/ai/incidents/analyze`
   - Identifies common triggers and patterns
   - Provides actionable recommendations

## 🔐 Security & Privacy

- JWT-based authentication with role-based access control
- Secure API endpoints with rate limiting
- Environment-based configuration
- Data privacy compliance for educational records

## 🗄️ Database Schema

The system uses PostgreSQL with Prisma ORM, including:

- **Users**: Educators, administrators, and support staff
- **Students**: Profile information, IEP goals, accommodations
- **Incidents**: Behavioral events with context and outcomes
- **Strategies**: Engagement interventions with effectiveness tracking
- **Analytics**: Aggregated data for reporting and insights

## 📊 Monitoring & Logging

- Structured logging with Winston
- API health checks at `/health`
- Error tracking and monitoring
- Performance metrics collection

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Check the documentation in `/docs`
- Review the API endpoints at `http://localhost:3001/health`
- Open an issue on GitHub

---

Built with ❤️ for inclusive education and student success.