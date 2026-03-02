'use client'
import { useEffect, useState, useCallback } from 'react';
import mqtt from 'mqtt';

export const useHiveMqtt = () => {
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState('Connecting...');
  const [logs, setLogs] = useState<{time: string, msg: string, type: 'info' | 'error' | 'success'}[]>([]);
  const [client, setClient] = useState<mqtt.MqttClient | null>(null);

  const addLog = useCallback((msg: string, type: 'info' | 'error' | 'success' = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [{ time, msg, type }, ...prev].slice(0, 50));
  }, []);

  useEffect(() => {
    // Note: Ensure your broker allows WSS on port 8884 or 8084
    const mqttClient = mqtt.connect('wss://broker.emqx.io:8084/mqtt');

    mqttClient.on('connect', () => {
      setStatus('Connected');
      addLog('System Link Established', 'success');
      mqttClient.subscribe('beehive/data');
    });

    // Inside useHiveMqtt.ts - Update the 'message' event listener

    mqttClient.on('message', (topic, message) => {
        try {
        const json = JSON.parse(message.toString());
        
        // Check if the status has transitioned to ALERT to avoid spamming logs
        setData((prevData: any) => {
            if (json.status === "ALERT" && prevData?.status !== "ALERT") {
            addLog(`CRITICAL SYSTEM ALERT: Hive sensors out of range!`, 'error');
            } else if (json.status === "OK" && prevData?.status === "ALERT") {
            addLog(`SYSTEM STABILIZED: All sensors back to normal.`, 'success');
            }
            return json;
        });
    
        } catch (e) {
        addLog('Data packet corrupted', 'error');
        }
    });

    mqttClient.on('error', (err) => {
      setStatus('Error');
      addLog(`Connection Failed: ${err.message}`, 'error');
    });

    setClient(mqttClient);
    return () => { mqttClient.end(); };
  }, [addLog]);

  const sendCommand = (subTopic: string, msg: string) => {
    if (client) client.publish(`beehive/cmd/${subTopic}`, msg);
  };

  return { data, status, logs, sendCommand };
};