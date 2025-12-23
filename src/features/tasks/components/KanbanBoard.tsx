
import React, { useState } from 'react';
import { MoreVertical, Calendar, User as UserIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import api from '@/lib/axios';
import { toast } from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
    DndContext,
    DragOverlay,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragStartEvent,
    DragOverEvent,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface KanbanBoardProps {
    tasks: any[];
    isLoading: boolean;
    onEditTask: (task: any) => void;
}

const SortableTask = ({ task, onEditTask, updatingTaskId }: any) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: task._id, data: { task } });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 group hover:border-primary-400 dark:hover:border-primary-600 transition-all cursor-grab active:cursor-grabbing mb-3"
        >
            <div className="flex justify-between items-start mb-2">
                <h4 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2 leading-tight group-hover:text-primary-600 transition-colors pointer-events-none">
                    {task.title}
                </h4>
                <button
                    onClick={(e) => {
                        e.stopPropagation(); // Prevent drag start
                        onEditTask(task);
                    }}
                    onPointerDown={(e) => e.stopPropagation()} // Prevent drag start on button click
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors opacity-0 group-hover:opacity-100"
                >
                    <MoreVertical className="w-4 h-4 text-gray-400" />
                </button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4 leading-relaxed pointer-events-none">
                {task.description}
            </p>

            <div className="flex items-center justify-between mt-auto pointer-events-none">
                <div className="flex -space-x-1.5 overflow-hidden">
                    {task.assignedTo?.slice(0, 3).map((user: any) => (
                        <div
                            key={user._id}
                            className="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-gray-800 bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center text-[8px] font-black text-primary-600"
                            title={user.name}
                        >
                            {user.name?.[0].toUpperCase()}
                        </div>
                    ))}
                    {task.assignedTo?.length > 3 && (
                        <div className="inline-block h-6 w-6 rounded-full ring-2 ring-white dark:ring-gray-800 bg-gray-100 dark:bg-gray-700 items-center justify-center flex text-[8px] font-black text-gray-500">
                            +{task.assignedTo.length - 3}
                        </div>
                    )}
                    {(!task.assignedTo || task.assignedTo.length === 0) && (
                        <div className="h-6 w-6 rounded-full border border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center">
                            <UserIcon className="w-3 h-3 text-gray-300" />
                        </div>
                    )}
                </div>

                <div className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${task.priority === 'high' ? 'text-red-600 bg-red-50 dark:bg-red-900/20' :
                    task.priority === 'medium' ? 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' :
                        'text-green-600 bg-green-50 dark:bg-green-900/20'
                    }`}>
                    {task.priority}
                </div>
            </div>

            <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-700 flex items-center justify-between pointer-events-none">
                <div className="flex items-center text-[10px] text-gray-400">
                    <Calendar className="w-3 h-3 mr-1" />
                    {task.dueDate ? format(new Date(task.dueDate), 'MMM dd') : 'No due date'}
                </div>
                {updatingTaskId === task._id && (
                    <Loader2 className="w-3 h-3 animate-spin text-primary-600" />
                )}
            </div>
        </div>
    );
};

const KanbanColumn = ({ id, title, tasks, color, onEditTask, updatingTaskId }: any) => {
    const { setNodeRef } = useSortable({ id: id, data: { type: 'Column', id } });

    return (
        <div ref={setNodeRef} className="bg-gray-50/50 dark:bg-gray-900/30 rounded-2xl p-4 border border-gray-100 dark:border-gray-800 min-h-[600px] flex flex-col">
            <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${color}`} />
                    <h3 className="font-bold text-gray-900 dark:text-white uppercase tracking-wider text-xs">{title}</h3>
                    <span className="bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-[10px] px-2 py-0.5 rounded-full font-bold">
                        {tasks.length}
                    </span>
                </div>
            </div>

            <div className="flex-1">
                <SortableContext items={tasks.map((t: any) => t._id)} strategy={verticalListSortingStrategy}>
                    {tasks.map((task: any) => (
                        <SortableTask
                            key={task._id}
                            task={task}
                            onEditTask={onEditTask}
                            updatingTaskId={updatingTaskId}
                        />
                    ))}
                </SortableContext>
            </div>
        </div>
    );
};

const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks: initialTasks, isLoading, onEditTask }) => {
    const queryClient = useQueryClient();
    const [activeId, setActiveId] = useState<string | null>(null);
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

    // We maintain a local state for immediate feedback during drag and drop
    // This will correspond to the `initialTasks` prop essentially, but updated optimistically
    // However, since we re-render on socket updates, we can just derive from props mostly
    // BUT dnd-kit works best with local state for smooth specific item movement.
    // For simplicity with react-query, we will rely on prop updates after invalidation, 
    // but we might need interim state if invalidation is slow.
    // Let's use `initialTasks` directly. If it feels janky, we can introduce local state.

    const columns = [
        { id: 'todo', title: 'To Do', color: 'bg-blue-500' },
        { id: 'in-progress', title: 'In Progress', color: 'bg-yellow-500' },
        { id: 'done', title: 'Done', color: 'bg-green-500' }
    ];

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);
    };

    const handleDragOver = () => {
        // We only care about drag end for the API call in this simple version
        // Drag over animations are handled by dnd-kit's sortable context mostly.
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const activeId = active.id as string;
        const overId = over.id as string;

        // Find the task and its current status
        const task = initialTasks.find(t => t._id === activeId);
        if (!task) return;

        let newStatus = '';

        // Check if dropped on a column directly
        if (columns.some(col => col.id === overId)) {
            newStatus = overId;
        } else {
            // Dropped on another task, find that task's status
            const overTask = initialTasks.find(t => t._id === overId);
            if (overTask) {
                newStatus = overTask.status;
            }
        }

        if (newStatus && newStatus !== task.status) {
            // Optimistic update could happen here, but we'll rely on fast API for now
            setUpdatingTaskId(activeId);
            try {
                const res = await api.put(`/updateTaskStatus/${activeId}`, { status: newStatus });
                if (res.data.success === 1) {
                    toast.success(`Moved to ${newStatus.replace('-', ' ')}`);
                    queryClient.invalidateQueries({ queryKey: ['tasks'] });
                    queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
                }
            } catch (error: any) {
                toast.error(error.response?.data?.message || 'Failed to update status');
            } finally {
                setUpdatingTaskId(null);
            }
        }
    };

    const getTasksByStatus = (status: string) => {
        return initialTasks.filter(task => task.status === status);
    };

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
                {[1, 2, 3].map(i => (
                    <div key={i} className="bg-gray-100 dark:bg-gray-800 rounded-2xl h-[500px]" />
                ))}
            </div>
        );
    }

    const activeTask = activeId ? initialTasks.find(t => t._id === activeId) : null;

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                {columns.map(column => (
                    <KanbanColumn
                        key={column.id}
                        id={column.id}
                        title={column.title}
                        color={column.color}
                        tasks={getTasksByStatus(column.id)}
                        onEditTask={onEditTask}
                        updatingTaskId={updatingTaskId}
                    />
                ))}
            </div>
            <DragOverlay>
                {activeTask ? (
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg border-2 border-primary-500 w-[300px] opacity-90 cursor-grabbing">
                        <h4 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2 mb-2">{activeTask.title}</h4>
                        <div className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded uppercase ${activeTask.priority === 'high' ? 'text-red-600 bg-red-50' :
                            activeTask.priority === 'medium' ? 'text-yellow-600 bg-yellow-50' :
                                'text-green-600 bg-green-50'
                            }`}>
                            {activeTask.priority}
                        </div>
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    );
};

export default KanbanBoard;
