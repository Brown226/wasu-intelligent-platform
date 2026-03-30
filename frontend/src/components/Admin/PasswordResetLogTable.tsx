import React from 'react';

interface PasswordResetLogTableProps {
  refreshTrigger: number;
}

const PasswordResetLogTable: React.FC<PasswordResetLogTableProps> = ({ refreshTrigger }) => {
  // 由于当前数据库中没有密码重置日志表，这里显示一个提示信息
  // 如果后续添加了相关功能，可以在这里实现日志展示逻辑
  
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">密码重置日志</h3>
      </div>
      <div className="p-6">
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">暂无密码重置日志</h3>
          <p className="mt-1 text-sm text-gray-500">
            系统当前未记录密码重置操作日志。
          </p>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetLogTable;