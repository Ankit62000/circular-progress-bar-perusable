import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  PanResponder,
  Vibration,
  Modal,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

const CIRCLE_SIZE = 120;
const SQUARE_SIZE = 220;
const STROKE_WIDTH = 10;
const RADIUS = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const HOLD_DURATION = 1500;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  task: string;
  onComplete?: (task: string, completedDay: number) => void;
  completedDays?: { [day: number]: boolean };
  textColor?: string;
  taskColor?: string;
};

export default function PressHoldCircularProgress({ 
  task, 
  onComplete, 
  completedDays = {},
  textColor = "#000",
  taskColor = "#000"
}: Props) {
  const [viewMode, setViewMode] = useState<"progress" | "calendar">("progress");
  const [showPopup, setShowPopup] = useState(false);
  const [renderCalendar, setRenderCalendar] = useState(false);

  const size = useRef(new Animated.Value(CIRCLE_SIZE)).current;
  const borderRadius = useRef(new Animated.Value(CIRCLE_SIZE / 2)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const tickScale = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0)).current;
  const calendarOpacity = useRef(new Animated.Value(0)).current;
  const progressOpacity = useRef(new Animated.Value(1)).current;
  const [isComplete, setIsComplete] = useState(false);

  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  const getTodayDay = () => {
    return new Date().getDate();
  };

  const calendarPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) => {
        return Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5;
      },
      onPanResponderRelease: (_, gesture) => {
        const swipeDistance = Math.sqrt(gesture.dx ** 2 + gesture.dy ** 2);
        if (swipeDistance > 20) {
          closeCalendar();
        }
      },
    })
  ).current;

  const progressPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) => {
        return Math.abs(gesture.dx) > 20 || Math.abs(gesture.dy) > 20;
      },
      onPanResponderRelease: (_, gesture) => {
        const swipeDistance = Math.sqrt(gesture.dx ** 2 + gesture.dy ** 2);
        if (swipeDistance > 30) {
          openCalendar();
        }
      },
    })
  ).current;

  const openCalendar = () => {
    setViewMode("calendar");
    setRenderCalendar(true);
    
    Animated.parallel([
      Animated.timing(size, { 
        toValue: SQUARE_SIZE, 
        duration: 250, 
        useNativeDriver: false 
      }),
      Animated.timing(borderRadius, { 
        toValue: 16, 
        duration: 250, 
        useNativeDriver: false 
      }),
      Animated.timing(progressOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(calendarOpacity, {
        toValue: 1,
        duration: 250,
        delay: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeCalendar = () => {
    Animated.parallel([
      Animated.timing(size, { 
        toValue: CIRCLE_SIZE, 
        duration: 250, 
        useNativeDriver: false 
      }),
      Animated.timing(borderRadius, { 
        toValue: CIRCLE_SIZE / 2, 
        duration: 250, 
        useNativeDriver: false 
      }),
      Animated.timing(calendarOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(progressOpacity, {
        toValue: 1,
        duration: 250,
        delay: 100,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setViewMode("progress");
        // Delay unmounting calendar to avoid jank
        setTimeout(() => setRenderCalendar(false), 50);
      }
    });
  };

  const startProgress = () => {
    Animated.timing(progress, { toValue: 1, duration: HOLD_DURATION, useNativeDriver: false }).start(
      ({ finished }) => {
        if (finished) {
          const todayDay = getTodayDay();
          setIsComplete(true);
          Vibration.vibrate(100);
          
          tickScale.setValue(0);
          Animated.spring(tickScale, { 
            toValue: 1, 
            useNativeDriver: true,
            tension: 50,
            friction: 3,
          }).start(() => {
            setTimeout(() => {
              setShowPopup(true);
              popupScale.setValue(0);
              Animated.spring(popupScale, {
                toValue: 1,
                useNativeDriver: true,
                tension: 50,
                friction: 7,
              }).start();
              
              setTimeout(() => {
                closePopup();
              }, 2000);
            }, 300);
          });
          
          onComplete?.(task, todayDay);
        }
      }
    );
  };

  const resetProgress = () => {
    Animated.timing(progress, { toValue: 0, duration: 200, useNativeDriver: false }).start(() =>
      setIsComplete(false)
    );
  };

  const closePopup = () => {
    Animated.timing(popupScale, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowPopup(false);
      setIsComplete(false);
      progress.setValue(0);
    });
  };

  const strokeDashoffset = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  const animatedStyle = {
    width: size as Animated.Value,
    height: size as Animated.Value,
    borderRadius: borderRadius as Animated.Value,
  };

  return (
    <>
      <Animated.View style={[styles.container, animatedStyle]}>
        {/* Progress View */}
        <Animated.View 
          {...progressPanResponder.panHandlers} 
          style={[
            { 
              width: '100%', 
              height: '100%',
              opacity: progressOpacity,
              position: 'absolute',
            },
            viewMode === 'calendar' && { pointerEvents: 'none' }
          ]}
        >
          <Pressable 
            onPressIn={startProgress} 
            onPressOut={resetProgress}
            disabled={viewMode === 'calendar'}
            style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
          >
            <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE}>
              <Circle
                cx={CIRCLE_SIZE / 2}
                cy={CIRCLE_SIZE / 2}
                r={RADIUS}
                stroke="#E5E7EB"
                strokeWidth={STROKE_WIDTH}
                fill="none"
              />
              <AnimatedCircle
                cx={CIRCLE_SIZE / 2}
                cy={CIRCLE_SIZE / 2}
                r={RADIUS}
                stroke="#4F46E5"
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                originX={CIRCLE_SIZE / 2}
                originY={CIRCLE_SIZE / 2}
              />
            </Svg>
            <View style={[styles.center, { width: CIRCLE_SIZE, height: CIRCLE_SIZE }]}>
              {isComplete ? (
                <Animated.Text style={{ transform: [{ scale: tickScale }], fontSize: 30 }}>✔️</Animated.Text>
              ) : (
                <Text style={[styles.task, { color: taskColor }]}>{task}</Text>
              )}
            </View>
          </Pressable>
        </Animated.View>

        {/* Calendar View */}
        {renderCalendar && (
          <Animated.View 
            {...calendarPanResponder.panHandlers} 
            style={[
              styles.calendar,
              { opacity: calendarOpacity }
            ]}
          >
            <View style={styles.week}>
              {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
                <Text key={idx} style={styles.weekDay}>
                  {d}
                </Text>
              ))}
            </View>
            
            <View style={styles.grid}>
              {days.map(day => {
                const isCompleted = completedDays[day];
                
                return (
                  <View key={day} style={styles.cell}>
                    <Text style={{ 
                      color: isCompleted ? "#22C55E" : "#EF4444",
                      fontSize: 20,
                      fontWeight: "bold"
                    }}>
                      {isCompleted ? "○" : "×"}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}
      </Animated.View>

      {/* Success Popup */}
      <Modal
        transparent={true}
        visible={showPopup}
        animationType="none"
        onRequestClose={closePopup}
      >
        <View style={styles.popupOverlay}>
          <Animated.View style={[
            styles.popupContainer,
            { transform: [{ scale: popupScale }] }
          ]}>
            <Text style={styles.popupEmoji}>🎉</Text>
            <Text style={styles.popupTitle}>Task Completed!</Text>
            <Text style={styles.popupMessage}>Today's task is complete</Text>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#fff", justifyContent: "center", alignItems: "center", elevation: 6 },
  center: { position: "absolute", justifyContent: "center", alignItems: "center" },
  task: { fontSize: 18, fontWeight: "600", textAlign: "center" },
  calendar: { 
    width: "100%", 
    height: "100%", 
    padding: 12, 
    justifyContent: "flex-start",
    position: 'absolute',
  },
  week: { 
    flexDirection: "row", 
    justifyContent: "space-around",
    marginBottom: 10,
    paddingHorizontal: 5,
  },
  weekDay: { 
    width: 24, 
    textAlign: "center", 
    fontWeight: "700", 
    fontSize: 13,
    color: "#333",
  },
  grid: { 
    flexDirection: "row", 
    flexWrap: "wrap",
    justifyContent: "flex-start",
  },
  cell: { 
    width: "14.28%", 
    height: 28, 
    justifyContent: "center", 
    alignItems: "center",
    marginBottom: 4,
  },
  popupOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  popupContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    minWidth: 250,
  },
  popupEmoji: {
    fontSize: 60,
    marginBottom: 15,
  },
  popupTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4F46E5",
    marginBottom: 10,
  },
  popupMessage: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
  },
});