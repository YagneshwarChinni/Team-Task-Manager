import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectId } from '../../../utils/supabase/info';

interface DashboardProps {
  accessToken: string;
}

export function Dashboard({ accessToken }: DashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-994ef255/dashboard`,
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading dashboard...</div>;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'todo':
        return 'bg-gray-100 text-gray-800';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'done':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'text-green-600';
      case 'medium':
        return 'text-yellow-600';
      case 'high':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">Overview of your tasks and projects</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 dark:from-indigo-600 dark:to-indigo-700 rounded-2xl shadow-xl p-6 card-3d">
          <div className="text-sm font-medium text-indigo-100">Total Projects</div>
          <div className="text-4xl font-bold text-white mt-2">{stats?.totalProjects || 0}</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 rounded-2xl shadow-xl p-6 card-3d">
          <div className="text-sm font-medium text-blue-100">My Tasks</div>
          <div className="text-4xl font-bold text-white mt-2">{stats?.totalTasks || 0}</div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-600 dark:from-yellow-600 dark:to-orange-700 rounded-2xl shadow-xl p-6 card-3d">
          <div className="text-sm font-medium text-yellow-100">In Progress</div>
          <div className="text-4xl font-bold text-white mt-2">{stats?.inProgressTasks || 0}</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-pink-600 dark:from-red-600 dark:to-pink-700 rounded-2xl shadow-xl p-6 card-3d">
          <div className="text-sm font-medium text-red-100">Overdue</div>
          <div className="text-4xl font-bold text-white mt-2">{stats?.overdueTasks || 0}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 card-3d">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Task Status Breakdown</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <span className="text-gray-700 dark:text-gray-300">To Do</span>
              <span className="font-semibold text-gray-900 dark:text-white text-lg">{stats?.todoTasks || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
              <span className="text-gray-700 dark:text-gray-300">In Progress</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400 text-lg">{stats?.inProgressTasks || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
              <span className="text-gray-700 dark:text-gray-300">Done</span>
              <span className="font-semibold text-green-600 dark:text-green-400 text-lg">{stats?.doneTasks || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 card-3d">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Recent Tasks</h2>
            <Link to="/app/tasks" className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.recentTasks?.length > 0 ? (
              stats.recentTasks.map((task: any) => (
                <div key={task.id} className="border-l-4 border-indigo-500 dark:border-indigo-400 pl-4 py-3 bg-gray-50 dark:bg-gray-700 rounded-r-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
                  <div className="font-medium text-gray-900 dark:text-white">{task.title}</div>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(task.status)}`}>
                      {task.status}
                    </span>
                    <span className={`text-xs font-medium ${getPriorityColor(task.priority)}`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">No recent tasks</p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 card-3d">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Projects</h2>
          <Link to="/app/projects" className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats?.projects?.length > 0 ? (
            stats.projects.map((project: any) => (
              <div key={project.id} className="border-2 border-gray-200 dark:border-gray-700 rounded-xl p-5 hover:shadow-xl hover:border-indigo-500 dark:hover:border-indigo-400 transition-all card-3d bg-gradient-to-br from-white to-gray-50 dark:from-gray-700 dark:to-gray-800">
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">{project.name}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 line-clamp-2">{project.description || 'No description'}</p>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 dark:border-gray-600">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                    </svg>
                    {project.members?.length || 0} members
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm col-span-3 text-center py-8">No projects yet. Create one to get started!</p>
          )}
        </div>
      </div>
    </div>
  );
}
