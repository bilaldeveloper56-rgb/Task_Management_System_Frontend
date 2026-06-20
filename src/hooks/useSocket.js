import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import { addNotificationLocally } from "../redux/notificationSlice";
import { updateTaskLocally } from "../redux/taskSlice";
import { addCommentLocally } from "../redux/commentSlice";

export const useSocket = () => {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
      }
      return;
    }

    // Connect to Backend Socket Server
    const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
    const socketInstance = io(socketUrl, {
      withCredentials: true,
    });
    socketRef.current = socketInstance;
    setSocket(socketInstance);

    // Join User-specific Room
    socketInstance.emit("join", user._id);

    // Listen for events
    socketInstance.on("connect", () => {
      console.log("Socket connected:", socketInstance.id);
    });

    socketInstance.on("new-notification", (data) => {
      // data is { title, message, ... }
      toast.success(data.message, {
        duration: 4000,
        position: "top-right",
      });
      
      // Build a notification object to append to list
      const fakeNotification = {
        _id: data._id || Date.now().toString(),
        receiver: user._id,
        sender: data.sender || { name: "System" },
        type: data.type || "INFO",
        message: data.message,
        isRead: false,
        board: data.board,
        task: data.task,
        createdAt: new Date().toISOString(),
      };
      dispatch(addNotificationLocally(fakeNotification));
    });

    socketInstance.on("task-updated", (task) => {
      dispatch(updateTaskLocally(task));
    });

    socketInstance.on("status-changed", (data) => {
      // data: { task }
      if (data && data.task) {
        dispatch(updateTaskLocally(data.task));
      }
    });

    socketInstance.on("new-comment", (data) => {
      // data: { comment }
      if (data && data.comment) {
        dispatch(addCommentLocally(data.comment));
      }
    });

    return () => {
      socketInstance.disconnect();
      socketRef.current = null;
      setSocket(null);
    };
  }, [isAuthenticated, user, dispatch]);

  return socket;
};

export default useSocket;
