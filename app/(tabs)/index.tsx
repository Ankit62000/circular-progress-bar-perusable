import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import PressHoldCircularProgress from "../../components/PressHoldCircularProgress";

export default function App() {
  const [completedTasks, setCompletedTasks] = useState<{ [day: number]: boolean }>({});

  const handleTaskComplete = (task: string, completedDay: number) => {
    console.log("Task Completed:", task, "on Day:", completedDay);
    
    setCompletedTasks(prev => ({
      ...prev,
      [completedDay]: true,
    }));
  };

  return (
    <LinearGradient colors={["#89253e", "#3a6186"]} style={styles.gradient}>
      <PressHoldCircularProgress 
        task="Learn Dev" 
        onComplete={handleTaskComplete} 
        completedDays={completedTasks}
        textColor="white"
        taskColor="black"
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1, justifyContent: "center", alignItems: "center" },
});