import { configureStore, combineReducers } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import boardReducer from "./boardSlice";
import taskReducer from "./taskSlice";
import commentReducer from "./commentSlice";
import notificationReducer from "./notificationSlice";
import teamReducer from "./teamSlice";
import { teamApi } from "./teamApi";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from "redux-persist";
// Custom local storage engine to bypass ESM/CJS default export resolution issue in Vite
const customLocalStorage = {
  getItem: (key) => {
    try {
      return Promise.resolve(localStorage.getItem(key));
    } catch {
      return Promise.resolve(null);
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
    return Promise.resolve();
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch {}
    return Promise.resolve();
  },
};

const rootReducer = combineReducers({
  auth: authReducer,
  boards: boardReducer,
  tasks: taskReducer,
  comments: commentReducer,
  notifications: notificationReducer,
  team: teamReducer,
  [teamApi.reducerPath]: teamApi.reducer,
});

const persistConfig = {
  key: "root",
  storage: customLocalStorage,
  whitelist: ["auth"], // Persist auth so that logins are instantly restored
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(teamApi.middleware),
});

export const persistor = persistStore(store);

export default store;
