"use client"
import React, { useState, useEffect } from 'react';
import { useHiveMqtt } from "@/hooks/useHiveMqtt";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Thermometer, Weight, Ruler, Activity, Radio, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import Image from "next/image";
import { logo } from "@/public/image";

export default function BeehiveDashboard() {
  const { data, status, logs, sendCommand } = useHiveMqtt();
  const [lastSeen, setLastSeen] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(true);

  // WATCHDOG: Detect if data stops flowing
  useEffect(() => {
    if (data) {
      setLastSeen(Date.now());
      setIsOffline(false);
    }
  }, [data]);

  useEffect(() => {
    const checker = setInterval(() => {
      if (lastSeen && Date.now() - lastSeen > 15000) {
        setIsOffline(true);
      }
    }, 5000);
    return () => clearInterval(checker);
  }, [lastSeen]);

  const isCritical = data?.status === "ALERT";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <div className="flex-grow">
        {/* Top Bar */}
        <div className="flex justify-between items-center bg-white p-4 shadow-sm border flex-col md:flex-row">
          <div className="flex items-center gap-3">
            <Image src={logo} alt="logo" width={80} height={80} className="object-contain" />
            <h1 className="text-xl font-bold uppercase tracking-wider text-slate-800">
              Oloolaiser Beehive Monitor
            </h1>
          </div>
          <div className="flex gap-2 mt-4 md:mt-0">
            <Badge variant={isOffline ? "destructive" : isCritical ? "destructive" : "success"} className="px-4 py-1 rounded-sm uppercase">
              {isOffline ? "CONNECTION LOST" : isCritical ? "CRITICAL ALERT" : "SYSTEM STABLE"}
            </Badge>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Offline Warning Banner */}
          {isOffline && (
            <div className="bg-red-500 text-white p-3 rounded-md shadow-lg flex items-center gap-3 animate-pulse">
              <AlertTriangle size={24} />
              <div>
                <p className="font-bold">HARDWARE OFFLINE</p>
                <p className="text-xs">No telemetry received in over 15 seconds. Check Hive ESP32 power.</p>
              </div>
            </div>
          )}

          {/* Sensor Grid */}
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity duration-500 ${isOffline ? 'opacity-50' : 'opacity-100'}`}>
            <DataCard title="Temperature" value={data?.temp} unit="°C" icon={<Thermometer />} 
              trend={data?.temp > 30 ? "Critical Heat" : "Optimal"} danger={data?.temp > 30} />
            
            <DataCard title="Total Weight" value={data?.weight} unit="kg" icon={<Weight />} 
              trend={`${data?.dailyDelta >= 0 ? '+' : ''}${data?.dailyDelta || 0}kg since baseline`} />
            
            <DataCard title="Security Dist" value={data?.dist} unit="cm" icon={<Ruler />} 
              trend={data?.dist > 10 ? "Hive Stolen" : "Position Secure"} danger={data?.dist > 10} />
            
            <DataCard title="Humidity" value={data?.hum} unit="%" icon={<Activity />} 
              trend="Brood Nest Humidity" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Command Center */}
            <Card className="lg:col-span-1 border-2 border-slate-200">
              <CardHeader><CardTitle className="text-xs font-black uppercase">Manual Diagnostics</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Button variant="outline" className="w-full justify-between" onClick={() => sendCommand('ping', 'ON')} disabled={isOffline}>
                  Test Hive Buzzer <Radio size={16} />
                </Button>
                <Button variant="destructive" className="w-full justify-between" onClick={() => sendCommand('sms', 'REMOTE CHECK')} disabled={isOffline}>
                  Request Status SMS <AlertTriangle size={16} />
                </Button>
              </CardContent>
            </Card>

            {/* Live Feed */}
            <Card className="lg:col-span-2 bg-slate-950 border-none text-green-400 shadow-2xl overflow-hidden">
              <CardHeader className="bg-slate-900 border-b border-slate-800 py-2">
                <CardTitle className="text-[10px] font-mono tracking-widest uppercase">System_Execution_Log</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[250px] p-4 font-mono text-[11px]">
                  {logs.map((log, i) => (
                    <div key={i} className={`mb-1 ${log.type === 'error' ? 'text-red-500' : 'opacity-80'}`}>
                      [{log.time}] {log.msg}
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* --- DYNAMIC FOOTER --- */}
      <footer className={`p-4 border-t flex items-center justify-center gap-3 transition-all duration-700 ${isOffline ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
        {isOffline ? (
          <>
            <XCircle size={18} className="animate-spin" />
            <span className="text-xs font-black uppercase tracking-[0.2em]">Communication Link Severed - Check Hive Hardware</span>
          </>
        ) : (
          <>
            <CheckCircle size={18} />
            <span className="text-xs font-black uppercase tracking-[0.2em]">All Systems Active - Monitoring Oloolaiser Hive Live</span>
          </>
        )}
      </footer>
    </div>
  );
}

function DataCard({ title, value, unit, icon, trend, danger }: any) {
  return (
    <Card className={`border-b-4 transition-all shadow-sm ${danger ? 'border-b-red-600 bg-red-50' : 'border-b-green-500'}`}>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{title}</span>
          <span className={danger ? 'text-red-600' : 'text-slate-400'}>{icon}</span>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-black">{value !== undefined ? value : '--'}</span>
          <span className="text-xs font-bold text-slate-500 uppercase">{unit}</span>
        </div>
        <p className={`text-[10px] mt-3 font-bold uppercase tracking-tight ${danger ? 'text-red-600' : 'text-slate-400'}`}>
          {trend}
        </p>
      </CardContent>
    </Card>
  );
}