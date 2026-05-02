import { useState, useEffect } from 'react';
import { projectId } from '../../../utils/supabase/info';

interface UserProfileProps {
  user: any;
  accessToken: string;
}

export function UserProfile({ user, accessToken }: UserProfileProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserStats();
  }, []);

  const fetchUserStats = async () => {
    try {
      const [projectsRes, tasksRes] = await Promise.all([
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-994ef255/projects`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        }),
        fetch(`https://${projectId}.supabase.co/functions/v1/make-server-994ef255/tasks/my-tasks`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        })
      ]);

      const projects = projectsRes.ok ? (await projectsRes.json()).projects || [] : [];
      const tasks = tasksRes.ok ? (await tasksRes.json()).tasks || [] : [];

      setStats({
        totalProjects: projects.length,
        adminProjects: projects.filter((p: any) => p.adminId === user.id).length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t: any) => t.status === 'done').length,
        inProgressTasks: tasks.filter((t: any) => t.status === 'in-progress').length,
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'superadmin':
        return 'bg-gradient-to-r from-orange-500 to-red-500 text-white';
      case 'admin':
        return 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white';
      default:
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'superadmin':
        return 'Super Administrator';
      case 'admin':
        return 'Administrator';
      default:
        return 'User';
    }
  };

  if (loading) {
    return <div className="text-center py-8 dark:text-gray-200">Loading profile...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
          My Profile
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">View your account information and activity</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 card-3d">
        <div className="flex items-start space-x-6">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-24 h-24 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-4xl font-bold text-white">
                {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase()}
              </span>
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-3">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                {user?.name || 'User'}
              </h2>
              <span className={`px-4 py-1 rounded-full text-sm font-semibold shadow-lg ${getRoleBadgeColor(user?.role)}`}>
                {getRoleLabel(user?.role)}
              </span>
              {user?.status === 'active' && (
                <span className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-sm font-semibold">
                  Active
                </span>
              )}
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">{user?.email}</p>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              <p>Member since: {new Date(user?.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 card-3d">
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Activity Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/30 dark:to-indigo-800/30 rounded-xl p-6 border border-indigo-200 dark:border-indigo-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Total Projects</p>
                <p className="text-3xl font-bold text-indigo-700 dark:text-indigo-300 mt-2">
                  {stats?.totalProjects || 0}
                </p>
                <p className="text-xs text-indigo-500 dark:text-indigo-400 mt-1">
                  {stats?.adminProjects || 0} as admin
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-500 rounded-lg flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/>
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 rounded-xl p-6 border border-purple-200 dark:border-purple-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Total Tasks</p>
                <p className="text-3xl font-bold text-purple-700 dark:text-purple-300 mt-2">
                  {stats?.totalTasks || 0}
                </p>
                <p className="text-xs text-purple-500 dark:text-purple-400 mt-1">
                  {stats?.completedTasks || 0} completed
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-xl p-6 border border-blue-200 dark:border-blue-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">In Progress</p>
                <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 mt-2">
                  {stats?.inProgressTasks || 0}
                </p>
                <p className="text-xs text-blue-500 dark:text-blue-400 mt-1">
                  Active tasks
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Account Details */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 card-3d">
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Account Details</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">User ID</p>
              <p className="text-gray-900 dark:text-white font-mono text-sm mt-1">{user?.id}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Email Address</p>
              <p className="text-gray-900 dark:text-white mt-1">{user?.email}</p>
            </div>
            <span className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-xs font-semibold">
              Verified
            </span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Role</p>
              <p className="text-gray-900 dark:text-white mt-1">{getRoleLabel(user?.role)}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Account Status</p>
              <p className="text-gray-900 dark:text-white mt-1 capitalize">{user?.status || 'Active'}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              user?.status === 'active'
                ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
            }`}>
              {user?.status === 'active' ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
