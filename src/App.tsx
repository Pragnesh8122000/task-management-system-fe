import { useEffect } from 'react';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import { queryClient } from './lib/react-query';
import AppRoutes from './routes';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { socketService } from './services/socket';

const SocketListener = () => {
    const { isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (isAuthenticated) {
            const socket = socketService.connect();

            socket.on('task_status_updated', (data: any) => {
                toast.success(`Task "${data.task.title}" status changed to ${data.newStatus}`);
                queryClient.invalidateQueries({ queryKey: ['tasks'] });
            });

            return () => {
                socketService.disconnect();
            };
        }
    }, [isAuthenticated, queryClient]);

    return null;
};

function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <AuthProvider>
                    <SocketListener />
                    <AppRoutes />
                    <Toaster position="top-right" />
                </AuthProvider>
            </BrowserRouter>
        </QueryClientProvider>
    );
}

export default App;
