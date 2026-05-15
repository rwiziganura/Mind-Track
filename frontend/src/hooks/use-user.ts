import { useState, useEffect } from "react";

export function useUser() {
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem("mindtrack_username") || "";
  });

  const saveUserName = (name: string) => {
    localStorage.setItem("mindtrack_username", name);
    setUserName(name);
  };

  const clearUserName = () => {
    localStorage.removeItem("mindtrack_username");
    setUserName("");
  };

  return { userName, saveUserName, clearUserName };
}
