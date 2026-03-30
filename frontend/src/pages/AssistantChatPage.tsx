import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ChatInterface from '../components/Chat/ChatInterface/ChatInterface';
import assistantService from '../services/assistantService';
import { SecondaryAssistant } from '../types';

const AssistantChatPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [assistant, setAssistant] = useState<SecondaryAssistant | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssistant = async () => {
      try {
        const data = await assistantService.getSecondaryAssistantById(id!);
        setAssistant(data);
      } catch (error) {
        console.error('获取助手信息失败:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchAssistant();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="absolute inset-0 w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!assistant) {
    return (
      <div className="absolute inset-0 w-full flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-xl font-medium text-gray-600 mb-2">助手不存在</h3>
          <p className="text-gray-500">请检查助手ID是否正确</p>
        </div>
      </div>
    );
  }

  const mode = assistant.mode || 'embed';

  if (mode === 'chat') {
    return (
      <div className="absolute inset-0 w-full">
        <ChatInterface assistantId={id!} />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full">
      <iframe 
        src={assistant.url || ''} 
        className="w-full h-full border-0 bg-white"
        title={assistant.name || '助手网页'}
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        allow="microphone"
      />
    </div>
  );
};

export default AssistantChatPage;
