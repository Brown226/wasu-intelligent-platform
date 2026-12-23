import React, { useState } from 'react';
import { User } from '../../types';
import adminService from '../../services/adminService';
import ConfirmDialog from '../Common/ConfirmDialog';

interface UserTableProps {
  users: User[];
  onRefresh: () => void;
}

const UserTable: React.FC<UserTableProps> = ({ users, onRefresh }) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState<string | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [showBatchResetDialog, setShowBatchResetDialog] = useState(false);
  const [showBatchDisableDialog, setShowBatchDisableDialog] = useState(false);
  const [batchDisableAction, setBatchDisableAction] = useState<'disable' | 'enable'>('disable');

  const handleBatchResetPassword = async () => {
    if (selectedUsers.size === 0) {
      alert('请选择要重置密码的用户');
      return;
    }
    setShowBatchResetDialog(true);
  };

  const confirmBatchResetPassword = async () => {
    try {
      await adminService.batchResetPassword(Array.from(selectedUsers));
      alert('批量密码重置成功');
      onRefresh();
      setSelectedUsers(new Set());
    } catch (error: any) {
      alert(error.message || '批量密码重置失败');
    } finally {
      setShowBatchResetDialog(false);
    }
  };

  const handleBatchDisable = async (action: 'disable' | 'enable') => {
    if (selectedUsers.size === 0) {
      alert(`请选择要${action === 'disable' ? '禁用' : '启用'}的用户`);
      return;
    }
    setBatchDisableAction(action);
    setShowBatchDisableDialog(true);
  };

  const confirmBatchDisable = async () => {
    try {
      await adminService.batchDisableUser(
        Array.from(selectedUsers),
        batchDisableAction === 'disable'
      );
      alert(batchDisableAction === 'disable' ? '批量禁用成功' : '批量启用成功');
      onRefresh();
      setSelectedUsers(new Set());
    } catch (error: any) {
      alert(error.message || (batchDisableAction === 'disable' ? '批量禁用失败' : '批量启用失败'));
    } finally {
      setShowBatchDisableDialog(false);
    }
  };

  const handleDelete = (userId: string) => {
    setShowDeleteDialog(userId);
  };

  const confirmDelete = async () => {
    if (showDeleteDialog) {
      try {
        await adminService.deleteUser(showDeleteDialog);
        onRefresh();
      } catch (error: any) {
        alert(error.message || '删除失败');
      } finally {
        setShowDeleteDialog(null);
      }
    }
  };

  const handleResetPassword = async (userId: string) => {
    if (window.confirm('确定要重置该用户的密码吗？')) {
      try {
        await adminService.resetPassword(userId);
        alert('密码重置成功');
        onRefresh();
      } catch (error: any) {
        alert(error.message || '密码重置失败');
      }
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    const user = users.find(u => u.id === userId);
    if (user?.role === 'admin') {
      return;
    }
    const newSelected = new Set(selectedUsers);
    if (checked) {
      newSelected.add(userId);
    } else {
      newSelected.delete(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUsers(new Set(users.filter(user => user.role !== 'admin').map(user => user.id)));
    } else {
      setSelectedUsers(new Set());
    }
  };

  const handleBatchDelete = async () => {
    if (selectedUsers.size === 0) {
      alert('请选择要删除的用户');
      return;
    }
    setShowBatchDeleteDialog(true);
  };

  const confirmBatchDelete = async () => {
    try {
      for (const userId of selectedUsers) {
        await adminService.deleteUser(userId);
      }
      alert('批量删除成功');
      onRefresh();
      setSelectedUsers(new Set());
    } catch (error: any) {
      alert(error.message || '批量删除失败');
    } finally {
      setShowBatchDeleteDialog(false);
    }
  };

  const handleDisableUser = async (userId: string, isActive: boolean) => {
    const action = isActive ? '禁用' : '启用';
    if (window.confirm(`确定要${action}这个用户吗？`)) {
      try {
        await adminService.disableUser(userId, isActive);
        alert(`${action}成功`);
        onRefresh();
      } catch (error: any) {
        alert(error.message || `${action}失败`);
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <input
                  type="checkbox"
                  checked={selectedUsers.size === users.filter(user => user.role !== 'admin').length && users.filter(user => user.role !== 'admin').length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                账号
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                用户名
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                部门
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                角色
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                状态
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                创建时间
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={selectedUsers.has(user.id)}
                    onChange={(e) => handleSelectUser(user.id, e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    disabled={user.role === 'admin'}
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.username}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {user.display_name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.department_name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.role || 'user'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.is_active ? (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      启用
                    </span>
                  ) : (
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      禁用
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {user.role !== 'admin' && (
                    <>
                      <button
                        onClick={() => handleResetPassword(user.id)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        密码重置
                      </button>
                      <button
                        onClick={() => handleDisableUser(user.id, user.is_active)}
                        className={user.is_active ? "text-yellow-600 hover:text-yellow-900 mr-3" : "text-green-600 hover:text-green-900 mr-3"}
                      >
                        {user.is_active ? '禁用' : '启用'}
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        删除
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 批量操作按钮 */}
      {selectedUsers.size > 0 && (
        <div className="px-6 py-4 flex items-center space-x-2 bg-gray-50 border-t border-gray-200">
          <button
            onClick={handleBatchDelete}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center space-x-2"
          >
            <span>批量删除</span>
          </button>
          <button
            onClick={handleBatchResetPassword}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <span>批量密码重置</span>
          </button>
          <button
            onClick={() => handleBatchDisable('disable')}
            className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors flex items-center space-x-2"
          >
            <span>批量禁用</span>
          </button>
          <button
            onClick={() => handleBatchDisable('enable')}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <span>批量启用</span>
          </button>
          <span className="text-sm text-gray-600">
            已选择 {selectedUsers.size} 个用户
          </span>
        </div>
      )}

      {/* 删除确认对话框 */}
      {showDeleteDialog && (
        <ConfirmDialog
          title="确认删除"
          message="确定要删除这个用户吗？此操作不可撤销。"
          onConfirm={confirmDelete}
          onCancel={() => setShowDeleteDialog(null)}
        />
      )}

      {/* 批量删除确认对话框 */}
      {showBatchDeleteDialog && (
        <ConfirmDialog
          title="批量删除确认"
          message={`确定要删除选中的 ${selectedUsers.size} 个用户吗？此操作不可撤销。`}
          onConfirm={confirmBatchDelete}
          onCancel={() => setShowBatchDeleteDialog(false)}
        />
      )}

      {/* 批量重置密码确认对话框 */}
      {showBatchResetDialog && (
        <ConfirmDialog
          title="批量密码重置确认"
          message={`确定要将选中的 ${selectedUsers.size} 个用户的密码重置为默认值"password"吗？`}
          onConfirm={confirmBatchResetPassword}
          onCancel={() => setShowBatchResetDialog(false)}
        />
      )}

      {/* 批量禁用/启用确认对话框 */}
      {showBatchDisableDialog && (
        <ConfirmDialog
          title={batchDisableAction === 'disable' ? '批量禁用确认' : '批量启用确认'}
          message={`确定要${batchDisableAction === 'disable' ? '禁用' : '启用'}选中的 ${selectedUsers.size} 个用户吗？`}
          onConfirm={confirmBatchDisable}
          onCancel={() => setShowBatchDisableDialog(false)}
        />
      )}
    </div>
  );
};

export default UserTable;