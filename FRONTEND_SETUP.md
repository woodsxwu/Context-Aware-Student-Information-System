# Frontend Setup & Authentication Guide

## What Was Fixed

The frontend buttons weren't working because:
1. **No Authentication**: API calls were missing JWT tokens in the Authorization header
2. **No Login Flow**: Users couldn't authenticate before accessing the dashboard
3. **No API Client**: Missing a centralized way to make authenticated requests
4. **Hard-coded Mock Data**: Frontend was falling back to mock data when API failed

## Solution Implemented

### 1. Authentication Service (`apps/web/src/lib/auth.ts`)
- Handles user login with email/password
- Stores JWT token in localStorage
- Provides token management methods
- Auto-redirects to login if token expires

### 2. API Client (`apps/web/src/lib/api.ts`)
- Automatically includes JWT token in all requests
- Handles 401 errors by redirecting to login
- Provides clean GET, POST, PUT, DELETE methods
- Works with TypeScript for type safety

### 3. Login Page (`apps/web/src/app/login/page.tsx`)
- User-friendly login form
- Email and password validation
- Error handling and loading states
- Redirects to dashboard on successful login

### 4. Updated Dashboard (`apps/web/src/app/page.tsx`)
- Authenticates on page load
- Fetches real student data from API
- Working "View" and "AI Suggest" buttons with navigation
- Working logout button
- Displays user's name in header
- Shows API connection status

### 5. Environment Configuration (`apps/web/.env.local`)
- Configures API URL for the frontend

## How to Use

### 1. Start Both Services

**Terminal 1 - Backend API:**
```bash
cd apps/api
npm run dev
# API runs on http://localhost:3001
```

**Terminal 2 - Frontend:**
```bash
cd apps/web
npm run dev
# Frontend runs on http://localhost:3000
```

### 2. Login to the System

Navigate to `http://localhost:3000` and you'll be redirected to `/login`

**Demo Credentials:**
- Email: `admin@school.edu`
- Password: `admin123`

**Other Demo Users:**
- Teacher: `sarah.johnson@school.edu` / `teacher123`
- Assistant: `mike.davis@school.edu` / `teacher123`

### 3. Use the Dashboard

Once logged in, you can:
- ✅ View all students in the table
- ✅ Click "View" button to navigate to student details (requires creating `/students/[id]` page)
- ✅ Click "AI Suggest" button to get AI insights (requires creating `/students/[id]/insights` page)
- ✅ Click "Logout" to sign out
- ✅ See real-time API connection status
- ✅ View actual student data from the database

## API Authentication

All API requests now include the Authorization header:
```
Authorization: Bearer <JWT_TOKEN>
```

The API expects:
- ✅ Valid JWT token from login endpoint
- ✅ Token to be sent with every protected endpoint
- ✅ Token automatically refreshes on login
- ✅ Invalid/expired tokens trigger redirect to login

## Database Seeding

The backend includes seeded demo data:
- 1 Admin user
- 2 Teachers  
- 2 Students with sample data
- Sample incidents and strategies

Make sure the database is running and migrations are applied:
```bash
# In the project root or apps/api
npm run db:seed
```

## Frontend Pages to Implement

To complete the system, you need to create:

1. **Student Details Page** (`apps/web/src/app/students/[id]/page.tsx`)
   - Display student information
   - Show incidents and strategies
   - Allow editing student data

2. **AI Insights Page** (`apps/web/src/app/students/[id]/insights/page.tsx`)
   - Display AI-generated suggestions
   - Show intervention recommendations
   - Display behavioral patterns

3. **Incident Reports** (Tab)
   - List all incidents
   - Add new incident reports
   - View incident details

4. **Analytics** (Tab)
   - Charts and graphs
   - Student progress tracking
   - System usage analytics

## Troubleshooting

### "401 Unauthorized" Error
- Make sure you're logged in
- Check that the JWT token is stored in localStorage
- Verify the API is running on port 3001
- Check browser console for error messages

### "API Disconnected" Status
- Ensure backend is running: `npm run dev` in `/apps/api`
- Check if port 3001 is available
- Verify DATABASE_URL in `.env` file

### Buttons Not Responding
- Check browser console for errors
- Make sure authentication token exists in localStorage
- Verify API endpoint URLs are correct
- Check network tab in DevTools to see API requests

### Student Data Not Loading
- Ensure database is seeded: `npm run db:seed`
- Check if students exist in database
- Verify user has permission to view students
- Check API logs for errors

## Next Steps

1. Create student detail pages
2. Implement incident reporting features
3. Add AI suggestion endpoint integration
4. Build analytics dashboard
5. Add file upload for student documents
6. Implement real-time notifications

## Security Notes

⚠️ **For Production:**
- Use stronger JWT_SECRET (currently: `your-super-secure-secret-key-change-in-production`)
- Set `NODE_ENV=production`
- Use HTTPS instead of HTTP
- Implement token refresh mechanism
- Add CSRF protection
- Implement rate limiting
- Use secure cookie flags for tokens
