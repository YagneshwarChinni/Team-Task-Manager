import { useState } from 'react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

export function FixAdminRole() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleFix = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-994ef255/fix-admin-role`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ email: 'yagneshwarchinni@gmail.com' })
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage('✅ Admin role updated! Please logout and login again to see the changes.');
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-6 max-w-sm">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
          Fix Admin Role
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Click the button below to update yagneshwarchinni@gmail.com to admin role.
        </p>
        <button
          onClick={handleFix}
          disabled={loading}
          className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Updating...' : 'Fix Admin Role'}
        </button>
        {message && (
          <div className="mt-4 text-sm text-gray-700 dark:text-gray-300">
            {message}
          </div>
        )}
      </div>
    </div>
  );
}
