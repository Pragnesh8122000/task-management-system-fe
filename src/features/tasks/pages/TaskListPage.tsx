import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { toast } from 'react-hot-toast';
import {
    Plus,
    Search,
    Filter,
    MoreVertical,
    Calendar,
    Tag,
    Trash2,
    Loader2,
    LayoutDashboard,
    List as ListIcon
} from 'lucide-react';
import { format } from 'date-fns';
import TaskModal from '../components/TaskModal';
import KanbanBoard from '../components/KanbanBoard';
import { socketService } from '@/services/socket';
import { useEffect } from 'react';

const TaskListPage = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');
    const [page] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [view, setView] = useState<'list' | 'board'>('list');
    const socket = socketService.getSocket();

    const { data, isLoading } = useQuery({
        queryKey: ['tasks', page, searchTerm],
        queryFn: async () => {
            const res = await api.get('/getTasks', {
                params: { page, limit: 50, search: searchTerm } // Increased limit for Kanban
            });
            return res.data.data;
        }
    });

    useEffect(() => {
        if (!socket) return;

        const handleTaskUpdate = () => {
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
        };

        socket.on('taskCreated', handleTaskUpdate);
        socket.on('taskUpdated', handleTaskUpdate);
        socket.on('taskStatusUpdated', handleTaskUpdate);
        socket.on('taskDeleted', handleTaskUpdate);

        return () => {
            socket.off('taskCreated', handleTaskUpdate);
            socket.off('taskUpdated', handleTaskUpdate);
            socket.off('taskStatusUpdated', handleTaskUpdate);
            socket.off('taskDeleted', handleTaskUpdate);
        };
    }, [socket, queryClient]);

    const tasks = data?.tasks || [];

    const handleCreateNew = () => {
        setSelectedTask(null);
        setIsModalOpen(true);
    };

    const handleEditTask = (task: any) => {
        setSelectedTask(task);
        setIsModalOpen(true);
    };

    const handleDeleteTask = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this task?')) return;

        setIsDeleting(id);
        try {
            const res = await api.delete(`/deleteTask/${id}`);
            if (res.data.success === 1) {
                toast.success('Task deleted successfully');
                queryClient.invalidateQueries({ queryKey: ['tasks'] });
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete task');
        } finally {
            setIsDeleting(null);
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'high': return 'text-red-600 bg-red-100 dark:bg-red-900/20';
            case 'medium': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20';
            case 'low': return 'text-green-600 bg-green-100 dark:bg-green-900/20';
            default: return 'text-gray-600 bg-gray-100 dark:bg-gray-900/20';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'done': return 'text-green-600 border-green-200 bg-green-50';
            case 'in-progress': return 'text-blue-600 border-blue-200 bg-blue-50';
            case 'todo': return 'text-gray-600 border-gray-200 bg-gray-50';
            default: return 'text-gray-600 border-gray-200 bg-gray-50';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tasks</h1>
                    <p className="text-gray-500 dark:text-gray-400">Manage and track your team tasks.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
                        <button
                            onClick={() => setView('list')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === 'list' ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                        >
                            <ListIcon className="w-4 h-4" />
                            List
                        </button>
                        <button
                            onClick={() => setView('board')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === 'board' ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                        >
                            <LayoutDashboard className="w-4 h-4" />
                            Board
                        </button>
                    </div>
                    <button
                        onClick={handleCreateNew}
                        className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition-all shadow-lg shadow-primary-200 dark:shadow-none font-bold text-sm"
                    >
                        <Plus className="w-4 h-4" />
                        New Task
                    </button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search tasks..."
                        className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 transition-all outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    <button className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 transition-colors">
                        <Filter className="w-4 h-4 mr-2" />
                        Status
                    </button>
                    <button className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 transition-colors">
                        <Tag className="w-4 h-4 mr-2" />
                        Priority
                    </button>
                </div>
            </div>

            {view === 'list' ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Task Details</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Priority</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Assignees</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                {isLoading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="animate-pulse">
                                            <td colSpan={6} className="px-6 py-4 h-20">
                                                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                                            </td>
                                        </tr>
                                    ))
                                ) : tasks.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500">No tasks found.</td>
                                    </tr>
                                ) : (
                                    tasks.map((task: any) => (
                                        <tr key={task._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <button
                                                    onClick={() => handleEditTask(task)}
                                                    className="text-left"
                                                >
                                                    <p className="font-semibold text-gray-900 dark:text-white line-clamp-1 hover:text-primary-600 transition-colors">{task.title}</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1">{task.description}</p>
                                                </button>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${getStatusColor(task.status)}`}>
                                                    {task.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-1 rounded-md text-xs font-bold capitalize ${getPriorityColor(task.priority)}`}>
                                                    {task.priority}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex -space-x-2">
                                                    {task.assignedTo?.slice(0, 3).map((user: any) => (
                                                        <div
                                                            key={user._id}
                                                            className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gradient-to-tr from-primary-600 to-primary-400 flex items-center justify-center text-[10px] font-bold text-white shadow-sm ring-1 ring-black/5"
                                                            title={user.name}
                                                        >
                                                            {user.name?.[0]?.toUpperCase()}
                                                        </div>
                                                    ))}
                                                    {task.assignedTo?.length > 3 && (
                                                        <div className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-[10px] font-bold text-gray-600 dark:text-gray-300 shadow-sm ring-1 ring-black/5">
                                                            +{task.assignedTo.length - 3}
                                                        </div>
                                                    )}
                                                    {(!task.assignedTo || task.assignedTo.length === 0) && (
                                                        <span className="text-xs text-gray-400 italic font-medium">Unassigned</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-xs font-medium text-gray-500 dark:text-gray-400">
                                                <div className="flex items-center">
                                                    <Calendar className="w-4 h-4 mr-2" />
                                                    {task.dueDate ? format(new Date(task.dueDate), 'MMM dd, yyyy') : 'No date'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleEditTask(task)}
                                                        className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors group/edit"
                                                        title="Edit Task"
                                                    >
                                                        <MoreVertical className="w-5 h-5 text-gray-400 group-hover/edit:text-blue-600" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteTask(task._id)}
                                                        disabled={isDeleting === task._id}
                                                        className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors group/delete"
                                                        title="Delete Task"
                                                    >
                                                        {isDeleting === task._id ? (
                                                            <Loader2 className="w-5 h-5 text-red-600 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-5 h-5 text-gray-400 group-hover/delete:text-red-600" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <KanbanBoard tasks={tasks} isLoading={isLoading} onEditTask={handleEditTask} />
            )}

            <TaskModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                task={selectedTask}
            />
        </div >
    );
};

export default TaskListPage;
