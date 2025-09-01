class FleetTelemetryClient {
    constructor() {
        this.websocket = null;
        this.isConnected = false;
        this.onDataCallback = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
    }
    
    connect(config) {
        return new Promise((resolve, reject) => {
            try {
                // Fleet Telemetry WebSocket端点
                const wsUrl = `wss://streaming.tesla.com/vehiclestream/${config.vehicleId}/?values=speed,odometer,soc,elevation,est_heading,est_lat,est_lng,power,shift_state,range,est_range,heading`;
                
                this.websocket = new WebSocket(wsUrl);
                
                this.websocket.onopen = () => {
                    console.log('Fleet Telemetry连接已建立');
                    this.isConnected = true;
                    this.reconnectAttempts = 0;
                    
                    // 发送认证信息
                    const authMessage = {
                        msg_type: "data:subscribe",
                        token: config.accessToken,
                        value: "speed,power,shift_state"
                    };
                    
                    this.websocket.send(JSON.stringify(authMessage));
                    resolve();
                };
                
                this.websocket.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        this.handleTelemetryData(data);
                    } catch (error) {
                        console.error('解析遥测数据失败:', error);
                    }
                };
                
                this.websocket.onerror = (error) => {
                    console.error('WebSocket错误:', error);
                    this.isConnected = false;
                    reject(error);
                };
                
                this.websocket.onclose = () => {
                    console.log('WebSocket连接关闭');
                    this.isConnected = false;
                    this.attemptReconnect(config);
                };
                
            } catch (error) {
                reject(error);
            }
        });
    }
    
    handleTelemetryData(data) {
        if (this.onDataCallback) {
            // 从遥测数据中提取加速踏板和RPM信息
            // 实际字段名可能需要根据API文档调整
            const extractedData = this.extractPedalFromTelemetry(data);
            
            if (extractedData !== null) {
                this.onDataCallback(extractedData);
            }
        }
    }
    
    extractPedalFromTelemetry(data) {
        const result = {};
        
        // 基于Tesla Fleet Telemetry的实际数据结构
        // 这需要根据实际API响应调整
        
        if (data.power !== undefined) {
            // 基于功率推算踏板位置 (简化方法)
            const power = parseFloat(data.power);
            const maxPower = 450; // Model 3约450kW最大功率
            
            if (power > 0) {
                result.pedalPosition = Math.min((power / maxPower) * 100, 100);
            }
        }
        
        // 如果有直接的踏板位置数据
        if (data.pedal_position !== undefined) {
            result.pedalPosition = parseFloat(data.pedal_position);
        }
        
        // 提取RPM数据
        if (data.motor_rpm !== undefined) {
            result.rpm = parseFloat(data.motor_rpm);
        } else if (data.speed !== undefined) {
            // 从车速估算RPM
            const speedKmh = parseFloat(data.speed) * 1.60934;
            result.rpm = (speedKmh / 120) * 15000;
        }
        
        return Object.keys(result).length > 0 ? result : null;
    }
    
    attemptReconnect(config) {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
            
            setTimeout(() => {
                this.connect(config);
            }, this.reconnectDelay * this.reconnectAttempts);
        } else {
            console.error('重连失败，请检查网络连接');
        }
    }
    
    onData(callback) {
        this.onDataCallback = callback;
    }
    
    disconnect() {
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
        }
        this.isConnected = false;
    }
}

// 增强的Tesla监控类
class EnhancedTeslaPedalMonitor extends TeslaPedalMonitor {
    constructor() {
        super();
        this.telemetryClient = new FleetTelemetryClient();
        this.setupTelemetryCallbacks();
    }
    
    setupTelemetryCallbacks() {
        this.telemetryClient.onData((data) => {
            if (data.pedalPosition !== undefined) {
                this.updatePedalDisplay(data.pedalPosition);
            }
            if (data.rpm !== undefined) {
                this.updateRPMDisplay(data.rpm);
            }
            this.updateStatistics(data.pedalPosition || 0, data.rpm);
        });
    }
    
    async connectToTesla() {
        const accessToken = document.getElementById('accessToken').value.trim();
        const vehicleId = document.getElementById('vehicleId').value.trim();
        
        if (!accessToken || !vehicleId) {
            alert('请输入访问令牌和车辆ID');
            return;
        }
        
        this.accessToken = accessToken;
        this.vehicleId = vehicleId;
        
        try {
            // 使用Fleet Telemetry连接
            await this.telemetryClient.connect({
                accessToken: accessToken,
                vehicleId: vehicleId
            });
            
            this.updateConnectionStatus(true);
            console.log('Fleet Telemetry连接成功');
            
        } catch (error) {
            console.error('连接失败:', error);
            
            // 回退到传统API
            try {
                const response = await this.makeApiCall(`/api/1/vehicles/${vehicleId}`);
                if (response.response) {
                    this.updateConnectionStatus(true);
                    console.log('传统API连接成功');
                }
            } catch (fallbackError) {
                console.error('传统API连接也失败:', fallbackError);
                alert('连接失败，请检查访问令牌和车辆ID');
                this.updateConnectionStatus(false);
            }
        }
    }
    
    startMonitoring() {
        if (!this.accessToken || !this.vehicleId) {
            alert('请先连接车辆');
            return;
        }
        
        this.isMonitoring = true;
        this.startBtn.disabled = true;
        this.stopBtn.disabled = false;
        
        if (this.telemetryClient.isConnected) {
            console.log('使用Fleet Telemetry进行实时监控');
        } else {
            console.log('使用传统API进行轮询监控');
            this.monitoringInterval = setInterval(async () => {
                await this.getVehicleData();
            }, 500);
        }
    }
    
    stopMonitoring() {
        super.stopMonitoring();
        
        if (this.telemetryClient.isConnected) {
            this.telemetryClient.disconnect();
        }
    }
}

// 重新定义全局函数以使用增强版本
function initializeMonitor() {
    monitor = new EnhancedTeslaPedalMonitor();
}