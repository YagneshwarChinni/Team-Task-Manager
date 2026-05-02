# Team Task Manager

A comprehensive full-stack task management platform designed for collaborative team environments. This application provides project management, task tracking, and user administration capabilities with role-based access control.

## Overview

Team Task Manager is a web-based solution that streamlines project workflows and task delegation for teams of any size. The platform features secure authentication, real-time task tracking, project collaboration tools, and administrative controls for user management.

## Key Features

- **Authentication System**: Secure user registration and login with JWT-based session management
- **Project Management**: Create and organize projects with team member assignments
- **Task Tracking**: Comprehensive task creation, assignment, and status monitoring
- **Team Collaboration**: Multi-user project access with role-based permissions
- **Administrative Dashboard**: Centralized user management and system oversight
- **Theme Support**: Light and dark mode with persistent user preferences
- **Alert System**: Automated notifications for overdue tasks and deadlines

## Technology Stack

### Frontend Technologies
- **React 18** with TypeScript for type-safe component development
- **React Router DOM v7** for client-side routing and navigation
- **Tailwind CSS v4** for utility-first styling and responsive design
- **Supabase Client** for authentication and real-time database interactions

### Backend Infrastructure
- **Supabase Edge Functions** running on Deno runtime for serverless API endpoints
- **Hono** lightweight web framework for efficient request handling
- **PostgreSQL** database utilizing Supabase KV Store for data persistence
- **JWT** authentication for secure, stateless session management

## Project Structure

The application follows a modular architecture separating frontend components, backend services, and configuration files.

```
src/
├── app/
│   ├── components/         # Reusable React components
│   │   ├── AdminDashboard.tsx
│   │   ├── Dashboard.tsx
│   │   ├── LandingPage.tsx
│   │   ├── Login.tsx
│   │   ├── Projects.tsx
│   │   ├── Tasks.tsx
│   │   └── ...
│   └── App.tsx            # Application entry point and routing
├── imports/               # Static assets and images
└── styles/               
    ├── theme.css          # Design tokens and variables
    ├── animations.css     # Animation definitions
    └── fonts.css          # Typography imports

supabase/functions/server/
├── index.tsx             # API route definitions and handlers
└── kv_store.tsx         # Database abstraction layer

utils/supabase/
└── info.ts              # Environment configuration
```

## Installation

### Prerequisites
- Node.js 18 or higher
- pnpm package manager
- Supabase account with project configured

### Setup Instructions

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Development environment**
   
   The application runs within the Chinni Make environment, which automatically configures the development server and handles hot module reloading.

3. **Backend deployment**
   
   Deploy the Supabase Edge Function to enable API functionality:
   - Navigate to Chinni Make settings
   - Select the Supabase panel
   - Click "Deploy" to publish the edge function to production

## Administrative Access

The system designates `yagneshwarchinni@gmail.com` as the primary administrator account.

### Activating Admin Privileges

After deploying the edge function, activate admin access using either method:

1. **Automatic activation**: Sign out of the application and sign back in. The system will automatically assign admin privileges upon re-authentication.

2. **Manual activation**: On the login page, enter the admin email address and click the "Fix Admin Role" button that appears.

Administrators have access to the admin dashboard at `/app/admin` with the following capabilities:
- User account management and role assignment
- System-wide statistics and analytics
- User activation and deactivation controls

## API Documentation

### Base URL
```
https://{projectId}.supabase.co/functions/v1/make-server-994ef255
```

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Register new user account |
| POST | `/auth/login` | Authenticate user and receive access token |
| GET | `/auth/me` | Retrieve current authenticated user details |

### Project Management Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/projects` | Retrieve all projects for authenticated user |
| GET | `/projects/:id` | Get details of a specific project |
| POST | `/projects` | Create new project |
| PUT | `/projects/:id` | Update project information |
| DELETE | `/projects/:id` | Delete project and associated tasks |
| POST | `/projects/:id/members` | Add team member to project |

### Task Management Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/tasks/my-tasks` | Retrieve all tasks assigned to current user |
| GET | `/projects/:id/tasks` | Get all tasks within a specific project |
| POST | `/tasks` | Create new task |
| PUT | `/tasks/:id` | Update task details and status |
| DELETE | `/tasks/:id` | Remove task from project |

### Administrative Endpoints
*Requires admin or super admin role*

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/users` | Retrieve list of all system users |
| GET | `/admin/stats` | Access system-wide statistics |
| PUT | `/admin/users/:id/role` | Modify user role assignment |
| PUT | `/admin/users/:id/status` | Update user account status |

### Dashboard Endpoint

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Retrieve user dashboard statistics and recent activity |

## Data Architecture

The application utilizes Supabase's key-value store for efficient data management. Data is organized using the following key patterns:

| Key Pattern | Purpose | Example |
|-------------|---------|---------|
| `user:{userId}` | User account information and metadata | `user:abc123` |
| `project:{projectId}` | Project details and configuration | `project:xyz789` |
| `task:{taskId}` | Individual task data and status | `task:def456` |
| `userRole:{userId}:{projectId}` | User permission mapping for projects | `userRole:abc123:xyz789` |

### Database Schema

Each entity contains the following core attributes:

**User Object**
- `id`: Unique identifier
- `email`: User email address
- `name`: Display name
- `role`: Account role (user/admin/superadmin)
- `status`: Account status (active/inactive)
- `createdAt`: Registration timestamp

**Project Object**
- `id`: Unique identifier
- `name`: Project name
- `description`: Project description
- `adminId`: Creator user ID
- `members`: Array of user IDs with access
- `createdAt`: Creation timestamp

**Task Object**
- `id`: Unique identifier
- `title`: Task title
- `description`: Detailed description
- `projectId`: Associated project
- `assignedTo`: Assigned user ID
- `status`: Current status (todo/in-progress/done)
- `priority`: Priority level (low/medium/high)
- `dueDate`: Deadline timestamp
- `createdBy`: Creator user ID
- `createdAt`: Creation timestamp

## Role-Based Access Control

The system implements three-tier role hierarchy with cascading permissions:

### User Role (Default)
- Create and manage personal projects
- Create, edit, and delete tasks within accessible projects
- View projects where assigned as team member
- Update own profile information

### Admin Role
All user permissions, plus:
- Access administrative dashboard
- View all system users and their details
- Modify user roles and permissions
- Activate or deactivate user accounts
- View system-wide analytics and statistics

### Super Admin Role
Reserved for future feature expansion and enterprise-level controls.

## Troubleshooting

### Admin Role Not Activating

**Symptoms**: User account shows "User" role instead of "Admin" after deployment

**Resolution**:
1. Ensure the Supabase edge function has been successfully deployed
2. Sign out of the application completely
3. Sign back in using the admin credentials
4. Alternatively, use the "Fix Admin Role" utility on the login page

### UI Changes Not Reflecting

**Symptoms**: Recent code changes or updates not visible in the browser

**Resolution**:
- Perform a hard refresh to bypass browser cache:
  - Windows/Linux: `Ctrl + Shift + R`
  - macOS: `Cmd + Shift + R`
- If issues persist, clear browser cache and cookies
- Restart the development server

### Edge Function Deployment Errors

**Symptoms**: API requests failing or returning 500 errors

**Resolution**:
1. Verify edge function deployment status in Supabase dashboard
2. Check function logs for specific error messages
3. Confirm all environment variables are properly configured
4. Ensure database tables and permissions are correctly set up

## Application Configuration

### Task Status Workflow
Tasks progress through three states:
```
todo → in-progress → done
```

### Priority Levels
Available priority settings:
- `low` - Non-urgent tasks
- `medium` - Standard priority (default)
- `high` - Critical or time-sensitive tasks

### Theme Persistence
User theme preferences (light/dark mode) are stored in browser localStorage and persist across sessions.

## Support

For technical support, bug reports, or feature requests, please contact:

**Project Administrator**: yagneshwarchinni@gmail.com

---

© 2026 Team Task Manager. All rights reserved.
