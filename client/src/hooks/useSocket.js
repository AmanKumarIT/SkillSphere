import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { getSocket, connectSocket, disconnectSocket } from '../socket/socket';

export const useSocket = () => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      const s = connectSocket();
      setSocket(s);
    } else {
      disconnectSocket();
      setSocket(null);
    }

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated]);

  return socket;
};
