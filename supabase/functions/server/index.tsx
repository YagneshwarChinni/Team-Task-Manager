import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to create Supabase client with service role
const getSupabaseAdmin = () => createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Helper function to create Supabase client with anon key
const getSupabaseClient = () => createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!,
);

// Middleware to verify authenticated user
const requireAuth = async (c: any, next: any) => {
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return c.json({ error: 'Unauthorized: No access token provided' }, 401);
  }

  const supabase = getSupabaseAdmin();
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);

  if (error || !user) {
    return c.json({ error: 'Unauthorized: Invalid access token' }, 401);
  }

  // Check if user is active
  const userData = await kv.get(`user:${user.id}`);
  if (userData?.status === 'inactive') {
    return c.json({ error: 'Account is inactive. Please contact administrator.' }, 403);
  }

  c.set('userId', user.id);
  c.set('userEmail', user.email);
  c.set('userRole', userData?.role || 'user');
  await next();
};

// Middleware to verify super admin or admin
const requireAdmin = async (c: any, next: any) => {
  const userId = c.get('userId');
  const userData = await kv.get(`user:${userId}`);

  if (userData?.role !== 'superadmin' && userData?.role !== 'admin') {
    return c.json({ error: 'Access denied. Admin privileges required.' }, 403);
  }

  await next();
};

// Health check endpoint
app.get("/make-server-994ef255/health", (c) => {
  return c.json({ status: "ok" });
});

// ============ AUTHENTICATION ROUTES ============

// Signup route
app.post("/make-server-994ef255/auth/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();

    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });

    if (error) {
      console.log('Signup error:', error);
      return c.json({ error: `Signup failed: ${error.message}` }, 400);
    }

    // Check if this is the admin email
    const isAdmin = email === 'yagneshwarchinni@gmail.com';

    // Store user data in KV store
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email: data.user.email,
      name,
      role: isAdmin ? 'admin' : 'user',
      status: 'active',
      createdAt: new Date().toISOString()
    });

    return c.json({
      message: 'User created successfully',
      user: { id: data.user.id, email: data.user.email, name, role: isAdmin ? 'admin' : 'user' }
    });
  } catch (error) {
    console.log('Signup exception:', error);
    return c.json({ error: `Signup failed: ${error.message}` }, 500);
  }
});

// Login route
app.post("/make-server-994ef255/auth/login", async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.log('Login error:', error);
      return c.json({ error: `Login failed: ${error.message}` }, 401);
    }

    // Get user data from KV store
    let userData = await kv.get(`user:${data.user.id}`);

    // Auto-fix admin role for yagneshwarchinni@gmail.com
    if (email === 'yagneshwarchinni@gmail.com' && userData && userData.role !== 'admin') {
      console.log('Auto-updating admin role for:', email);
      userData = { ...userData, role: 'admin', updatedAt: new Date().toISOString() };
      await kv.set(`user:${data.user.id}`, userData);
    }

    return c.json({
      accessToken: data.session.access_token,
      user: userData || { id: data.user.id, email: data.user.email }
    });
  } catch (error) {
    console.log('Login exception:', error);
    return c.json({ error: `Login failed: ${error.message}` }, 500);
  }
});

// Get current user
app.get("/make-server-994ef255/auth/me", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const userData = await kv.get(`user:${userId}`);

    if (!userData) {
      return c.json({ error: 'User not found' }, 404);
    }

    return c.json({ user: userData });
  } catch (error) {
    console.log('Get user exception:', error);
    return c.json({ error: `Failed to get user: ${error.message}` }, 500);
  }
});

// ============ PROJECT ROUTES ============

// Create project
app.post("/make-server-994ef255/projects", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { name, description } = await c.req.json();

    if (!name) {
      return c.json({ error: 'Project name is required' }, 400);
    }

    const projectId = crypto.randomUUID();
    const project = {
      id: projectId,
      name,
      description: description || '',
      adminId: userId,
      members: [userId],
      createdAt: new Date().toISOString()
    };

    await kv.set(`project:${projectId}`, project);
    // Store user role as admin
    await kv.set(`userRole:${userId}:${projectId}`, { role: 'admin' });

    return c.json({ project });
  } catch (error) {
    console.log('Create project exception:', error);
    return c.json({ error: `Failed to create project: ${error.message}` }, 500);
  }
});

// Get all projects for current user
app.get("/make-server-994ef255/projects", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');

    // Get all user roles to find projects
    const userRoles = await kv.getByPrefix(`userRole:${userId}:`);
    const projectIds = userRoles.map((role: any) => {
      const key = Object.keys(role)[0];
      return key.split(':')[2];
    });

    // Get all projects
    const allProjects = await kv.getByPrefix('project:');
    const userProjects = allProjects.filter((p: any) => p.members?.includes(userId));

    return c.json({ projects: userProjects });
  } catch (error) {
    console.log('Get projects exception:', error);
    return c.json({ error: `Failed to get projects: ${error.message}` }, 500);
  }
});

// Get single project
app.get("/make-server-994ef255/projects/:id", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');

    const project = await kv.get(`project:${projectId}`);

    if (!project) {
      return c.json({ error: 'Project not found' }, 404);
    }

    // Check if user is a member
    if (!project.members?.includes(userId)) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Get user role
    const userRole = await kv.get(`userRole:${userId}:${projectId}`);

    return c.json({ project, userRole: userRole?.role || 'member' });
  } catch (error) {
    console.log('Get project exception:', error);
    return c.json({ error: `Failed to get project: ${error.message}` }, 500);
  }
});

// Update project
app.put("/make-server-994ef255/projects/:id", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const { name, description } = await c.req.json();

    const project = await kv.get(`project:${projectId}`);

    if (!project) {
      return c.json({ error: 'Project not found' }, 404);
    }

    // Check if user is admin
    const userRole = await kv.get(`userRole:${userId}:${projectId}`);
    if (userRole?.role !== 'admin') {
      return c.json({ error: 'Only admins can update projects' }, 403);
    }

    const updatedProject = {
      ...project,
      name: name || project.name,
      description: description !== undefined ? description : project.description,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`project:${projectId}`, updatedProject);

    return c.json({ project: updatedProject });
  } catch (error) {
    console.log('Update project exception:', error);
    return c.json({ error: `Failed to update project: ${error.message}` }, 500);
  }
});

// Delete project
app.delete("/make-server-994ef255/projects/:id", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');

    const project = await kv.get(`project:${projectId}`);

    if (!project) {
      return c.json({ error: 'Project not found' }, 404);
    }

    // Check if user is admin
    const userRole = await kv.get(`userRole:${userId}:${projectId}`);
    if (userRole?.role !== 'admin') {
      return c.json({ error: 'Only admins can delete projects' }, 403);
    }

    // Delete project and all related tasks
    await kv.del(`project:${projectId}`);

    // Delete all tasks for this project
    const allTasks = await kv.getByPrefix('task:');
    const projectTasks = allTasks.filter((t: any) => t.projectId === projectId);
    for (const task of projectTasks) {
      await kv.del(`task:${task.id}`);
    }

    // Delete all user roles for this project
    for (const memberId of project.members) {
      await kv.del(`userRole:${memberId}:${projectId}`);
    }

    return c.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.log('Delete project exception:', error);
    return c.json({ error: `Failed to delete project: ${error.message}` }, 500);
  }
});

// Add member to project
app.post("/make-server-994ef255/projects/:id/members", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const { memberEmail, role = 'member' } = await c.req.json();

    if (!memberEmail) {
      return c.json({ error: 'Member email is required' }, 400);
    }

    const project = await kv.get(`project:${projectId}`);

    if (!project) {
      return c.json({ error: 'Project not found' }, 404);
    }

    // Check if user is admin
    const userRole = await kv.get(`userRole:${userId}:${projectId}`);
    if (userRole?.role !== 'admin') {
      return c.json({ error: 'Only admins can add members' }, 403);
    }

    // Find user by email
    const allUsers = await kv.getByPrefix('user:');
    const memberUser = allUsers.find((u: any) => u.email === memberEmail);

    if (!memberUser) {
      return c.json({ error: 'User not found' }, 404);
    }

    if (project.members.includes(memberUser.id)) {
      return c.json({ error: 'User is already a member' }, 400);
    }

    // Add member to project
    project.members.push(memberUser.id);
    await kv.set(`project:${projectId}`, project);
    await kv.set(`userRole:${memberUser.id}:${projectId}`, { role });

    return c.json({ message: 'Member added successfully', member: memberUser });
  } catch (error) {
    console.log('Add member exception:', error);
    return c.json({ error: `Failed to add member: ${error.message}` }, 500);
  }
});

// ============ TASK ROUTES ============

// Create task
app.post("/make-server-994ef255/tasks", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const { title, description, projectId, assignedTo, status = 'todo', priority = 'medium', dueDate } = await c.req.json();

    if (!title || !projectId) {
      return c.json({ error: 'Title and projectId are required' }, 400);
    }

    // Check if user is a member of the project
    const project = await kv.get(`project:${projectId}`);
    if (!project || !project.members.includes(userId)) {
      return c.json({ error: 'Access denied' }, 403);
    }

    const taskId = crypto.randomUUID();
    const task = {
      id: taskId,
      title,
      description: description || '',
      projectId,
      assignedTo: assignedTo || null,
      status,
      priority,
      dueDate: dueDate || null,
      createdBy: userId,
      createdAt: new Date().toISOString()
    };

    await kv.set(`task:${taskId}`, task);

    return c.json({ task });
  } catch (error) {
    console.log('Create task exception:', error);
    return c.json({ error: `Failed to create task: ${error.message}` }, 500);
  }
});

// Get all tasks for a project
app.get("/make-server-994ef255/projects/:id/tasks", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');

    const project = await kv.get(`project:${projectId}`);

    if (!project || !project.members.includes(userId)) {
      return c.json({ error: 'Access denied' }, 403);
    }

    const allTasks = await kv.getByPrefix('task:');
    const projectTasks = allTasks.filter((t: any) => t.projectId === projectId);

    return c.json({ tasks: projectTasks });
  } catch (error) {
    console.log('Get tasks exception:', error);
    return c.json({ error: `Failed to get tasks: ${error.message}` }, 500);
  }
});

// Get all tasks for current user
app.get("/make-server-994ef255/tasks/my-tasks", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');

    const allTasks = await kv.getByPrefix('task:');
    const userTasks = allTasks.filter((t: any) => t.assignedTo === userId);

    return c.json({ tasks: userTasks });
  } catch (error) {
    console.log('Get my tasks exception:', error);
    return c.json({ error: `Failed to get tasks: ${error.message}` }, 500);
  }
});

// Update task
app.put("/make-server-994ef255/tasks/:id", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const taskId = c.req.param('id');
    const updates = await c.req.json();

    const task = await kv.get(`task:${taskId}`);

    if (!task) {
      return c.json({ error: 'Task not found' }, 404);
    }

    // Check if user is a member of the project
    const project = await kv.get(`project:${task.projectId}`);
    if (!project || !project.members.includes(userId)) {
      return c.json({ error: 'Access denied' }, 403);
    }

    const updatedTask = {
      ...task,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`task:${taskId}`, updatedTask);

    return c.json({ task: updatedTask });
  } catch (error) {
    console.log('Update task exception:', error);
    return c.json({ error: `Failed to update task: ${error.message}` }, 500);
  }
});

// Delete task
app.delete("/make-server-994ef255/tasks/:id", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const taskId = c.req.param('id');

    const task = await kv.get(`task:${taskId}`);

    if (!task) {
      return c.json({ error: 'Task not found' }, 404);
    }

    // Check if user is admin of the project
    const userRole = await kv.get(`userRole:${userId}:${task.projectId}`);
    if (userRole?.role !== 'admin') {
      return c.json({ error: 'Only admins can delete tasks' }, 403);
    }

    await kv.del(`task:${taskId}`);

    return c.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.log('Delete task exception:', error);
    return c.json({ error: `Failed to delete task: ${error.message}` }, 500);
  }
});

// Get dashboard stats
app.get("/make-server-994ef255/dashboard", requireAuth, async (c) => {
  try {
    const userId = c.get('userId');

    // Get user's projects
    const allProjects = await kv.getByPrefix('project:');
    const userProjects = allProjects.filter((p: any) => p.members?.includes(userId));

    // Get all tasks for user's projects
    const allTasks = await kv.getByPrefix('task:');
    const projectIds = userProjects.map((p: any) => p.id);
    const relevantTasks = allTasks.filter((t: any) => projectIds.includes(t.projectId));

    // Calculate stats
    const myTasks = relevantTasks.filter((t: any) => t.assignedTo === userId);
    const today = new Date();
    const overdueTasks = myTasks.filter((t: any) => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) < today && t.status !== 'done';
    });

    const stats = {
      totalProjects: userProjects.length,
      totalTasks: myTasks.length,
      todoTasks: myTasks.filter((t: any) => t.status === 'todo').length,
      inProgressTasks: myTasks.filter((t: any) => t.status === 'in-progress').length,
      doneTasks: myTasks.filter((t: any) => t.status === 'done').length,
      overdueTasks: overdueTasks.length,
      recentTasks: myTasks.slice(0, 5),
      projects: userProjects
    };

    return c.json(stats);
  } catch (error) {
    console.log('Get dashboard exception:', error);
    return c.json({ error: `Failed to get dashboard: ${error.message}` }, 500);
  }
});

// ============ ADMIN ROUTES ============

// Get all users (admin only)
app.get("/make-server-994ef255/admin/users", requireAuth, requireAdmin, async (c) => {
  try {
    const allUsers = await kv.getByPrefix('user:');
    return c.json({ users: allUsers });
  } catch (error) {
    console.log('Get users exception:', error);
    return c.json({ error: `Failed to get users: ${error.message}` }, 500);
  }
});

// Update user role (admin only)
app.put("/make-server-994ef255/admin/users/:id/role", requireAuth, requireAdmin, async (c) => {
  try {
    const targetUserId = c.req.param('id');
    const { role } = await c.req.json();

    if (!['user', 'admin', 'superadmin'].includes(role)) {
      return c.json({ error: 'Invalid role' }, 400);
    }

    const user = await kv.get(`user:${targetUserId}`);
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    // Prevent changing admin's own role
    const currentUserId = c.get('userId');
    const currentUser = await kv.get(`user:${currentUserId}`);
    if (targetUserId === currentUserId && (currentUser.role === 'admin' || currentUser.role === 'superadmin')) {
      return c.json({ error: 'Cannot change your own role' }, 400);
    }

    const updatedUser = { ...user, role, updatedAt: new Date().toISOString() };
    await kv.set(`user:${targetUserId}`, updatedUser);

    return c.json({ user: updatedUser });
  } catch (error) {
    console.log('Update user role exception:', error);
    return c.json({ error: `Failed to update user role: ${error.message}` }, 500);
  }
});

// Update user status (admin only)
app.put("/make-server-994ef255/admin/users/:id/status", requireAuth, requireAdmin, async (c) => {
  try {
    const targetUserId = c.req.param('id');
    const { status } = await c.req.json();

    if (!['active', 'inactive'].includes(status)) {
      return c.json({ error: 'Invalid status' }, 400);
    }

    const user = await kv.get(`user:${targetUserId}`);
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    // Prevent deactivating super admin's own account
    const currentUserId = c.get('userId');
    if (targetUserId === currentUserId) {
      return c.json({ error: 'Cannot change your own account status' }, 400);
    }

    const updatedUser = { ...user, status, updatedAt: new Date().toISOString() };
    await kv.set(`user:${targetUserId}`, updatedUser);

    return c.json({ user: updatedUser });
  } catch (error) {
    console.log('Update user status exception:', error);
    return c.json({ error: `Failed to update user status: ${error.message}` }, 500);
  }
});

// Get admin stats (admin only)
app.get("/make-server-994ef255/admin/stats", requireAuth, requireAdmin, async (c) => {
  try {
    const allUsers = await kv.getByPrefix('user:');
    const allProjects = await kv.getByPrefix('project:');
    const allTasks = await kv.getByPrefix('task:');

    const stats = {
      totalUsers: allUsers.length,
      activeUsers: allUsers.filter((u: any) => u.status === 'active').length,
      inactiveUsers: allUsers.filter((u: any) => u.status === 'inactive').length,
      totalProjects: allProjects.length,
      totalTasks: allTasks.length,
      recentUsers: allUsers.slice(-5).reverse()
    };

    return c.json(stats);
  } catch (error) {
    console.log('Get admin stats exception:', error);
    return c.json({ error: `Failed to get admin stats: ${error.message}` }, 500);
  }
});

// Fix admin user role - one-time migration endpoint
app.post("/make-server-994ef255/fix-admin-role", async (c) => {
  try {
    const { email } = await c.req.json();

    if (email !== 'yagneshwarchinni@gmail.com') {
      return c.json({ error: 'This endpoint is only for the admin user' }, 400);
    }

    // Find user by email
    const allUsers = await kv.getByPrefix('user:');
    const adminUser = allUsers.find((u: any) => u.email === email);

    if (!adminUser) {
      return c.json({ error: 'User not found' }, 404);
    }

    // Update user role to admin
    const updatedUser = { ...adminUser, role: 'admin', updatedAt: new Date().toISOString() };
    await kv.set(`user:${adminUser.id}`, updatedUser);

    return c.json({
      message: 'Admin role updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.log('Fix admin role exception:', error);
    return c.json({ error: `Failed to fix admin role: ${error.message}` }, 500);
  }
});

Deno.serve(app.fetch);