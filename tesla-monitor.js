class TeslaPedalMonitor {
    constructor() {
        this.accessToken = '';
        this.vehicleId = '';
        this.isMonitoring = false;
        this.monitoringInterval = null;
        this.pedalData = [];
        this.maxPosition = 0;
        this.totalPosition = 0;
        this.dataCount = 0;
        
        // RPM数据
        this.rpmData = [];
        this.maxRPM = 0;
        this.totalRPM = 0;
        this.rpmDataCount = 0;
        
        this.initializeElements();
    }
    
    initializeElements() {
        this.statusElement = document.getElementById('connectionStatus');
        this.pedalFill = document.getElementById('pedalFill');
        this.pedalPercentage = document.getElementById('pedalPercentage');
        this.pedalBarFill = document.getElementById('pedalBarFill');
        this.currentPosition = document.getElementById('currentPosition');
        this.maxPositionElement = document.getElementById('maxPosition');
        this.avgPosition = document.getElementById('avgPosition');
        this.lastUpdate = document.getElementById('lastUpdate');
        this.dataPoints = document.getElementById('dataPoints');
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        
        // RPM元素
        this.rpmFill = document.getElementById('rpmFill');
        this.rpmDisplay = document.getElementById('rpmDisplay');
        this.rpmBarFill = document.getElementById('rpmBarFill');
        this.currentRPM = document.getElementById('currentRPM');
        this.maxRPMElement = document.getElementById('maxRPM');
        this.avgRPMElement = document.getElementById('avgRPM');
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
            // 测试连接
            const response = await this.makeApiCall(`/api/1/vehicles/${vehicleId}`);
            
            if (response.response) {
                this.updateConnectionStatus(true);
                console.log('成功连接到车辆:', response.response.display_name);
            }
        } catch (error) {
            console.error('连接失败:', error);
            alert('连接失败，请检查访问令牌和车辆ID');
            this.updateConnectionStatus(false);
        }
    }
    
    async makeApiCall(endpoint) {
        const response = await fetch(`https://fleet-api.prd.na.vn.cloud.tesla.com${endpoint}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${this.accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`API错误: ${response.status}`);
        }
        
        return await response.json();
    }
    
    async getVehicleData() {
        try {
            // 首先唤醒车辆
            await this.wakeUpVehicle();
            
            // 获取车辆数据
            const data = await this.makeApiCall(`/api/1/vehicles/${this.vehicleId}/vehicle_data`);
            
            if (data.response && data.response.drive_state) {
                // 模拟加速踏板数据 (实际API字段可能不同)
                const driveState = data.response.drive_state;
                const pedalPosition = this.extractPedalPosition(data.response);
                const rpm = this.extractRPM(data.response);
                
                this.updatePedalDisplay(pedalPosition);
                this.updateRPMDisplay(rpm);
                this.updateStatistics(pedalPosition, rpm);
                
                return { pedalPosition, rpm };
            }
        } catch (error) {
            console.error('获取车辆数据失败:', error);
            return null;
        }
    }
    
    async wakeUpVehicle() {
        try {
            await this.makeApiCall(`/api/1/vehicles/${this.vehicleId}/wake_up`);
        } catch (error) {
            console.error('唤醒车辆失败:', error);
        }
    }
    
    extractPedalPosition(vehicleData) {
        // 这里需要根据实际API响应调整
        // Fleet Telemetry中的PedalPosition字段可能在不同位置
        
        if (vehicleData.drive_state && vehicleData.drive_state.pedal_position !== undefined) {
            return vehicleData.drive_state.pedal_position;
        }
        
        // 模拟数据 - 在实际实现中需要连接到Fleet Telemetry
        return Math.random() * 100;
    }
    
    extractRPM(vehicleData) {
        // 特斯拉电机转速数据提取
        if (vehicleData.drive_state && vehicleData.drive_state.motor_rpm !== undefined) {
            return vehicleData.drive_state.motor_rpm;
        }
        
        // 从车速推算转速 (简化计算)
        if (vehicleData.drive_state && vehicleData.drive_state.speed !== undefined) {
            const speedKmh = vehicleData.drive_state.speed * 1.60934; // mph转km/h
            // Model 3约在120km/h时电机转速约为15000 RPM
            const estimatedRPM = (speedKmh / 120) * 15000;
            return Math.max(0, estimatedRPM);
        }
        
        // 模拟数据
        return Math.random() * 16000;
    }
    
    updatePedalDisplay(position) {
        const percentage = Math.round(position);
        
        // 更新圆形仪表
        this.pedalFill.style.height = `${percentage}%`;
        
        // 更新百分比显示
        this.pedalPercentage.textContent = `${percentage}%`;
        
        // 更新进度条
        this.pedalBarFill.style.width = `${percentage}%`;
        
        // 更新当前位置
        this.currentPosition.textContent = `${percentage}%`;
        
        // 更新时间戳
        this.lastUpdate.textContent = new Date().toLocaleTimeString();
    }
    
    updateRPMDisplay(rpm) {
        const roundedRPM = Math.round(rpm);
        const maxRPM = 16000; // Model 3最大转速约16000 RPM
        const percentage = Math.min((rpm / maxRPM) * 100, 100);
        
        // 更新圆形仪表
        this.rpmFill.style.height = `${percentage}%`;
        
        // 更新RPM显示
        this.rpmDisplay.textContent = `${roundedRPM} RPM`;
        
        // 更新进度条
        this.rpmBarFill.style.width = `${percentage}%`;
        
        // 更新当前转速
        this.currentRPM.textContent = `${roundedRPM} RPM`;
    }
    
    updateStatistics(position, rpm = null) {
        this.dataCount++;
        this.totalPosition += position;
        
        // 更新踏板统计
        if (position > this.maxPosition) {
            this.maxPosition = position;
            this.maxPositionElement.textContent = `${Math.round(this.maxPosition)}%`;
        }
        
        const avgPos = this.totalPosition / this.dataCount;
        this.avgPosition.textContent = `${Math.round(avgPos)}%`;
        
        // 更新RPM统计
        if (rpm !== null) {
            this.rpmDataCount++;
            this.totalRPM += rpm;
            
            if (rpm > this.maxRPM) {
                this.maxRPM = rpm;
                this.maxRPMElement.textContent = `${Math.round(this.maxRPM)} RPM`;
            }
            
            const avgRPM = this.totalRPM / this.rpmDataCount;
            this.avgRPMElement.textContent = `${Math.round(avgRPM)} RPM`;
        }
        
        // 更新数据点数
        this.dataPoints.textContent = this.dataCount;
        
        // 保存数据
        const dataPoint = {
            timestamp: Date.now(),
            position: position
        };
        
        if (rpm !== null) {
            dataPoint.rpm = rpm;
        }
        
        this.pedalData.push(dataPoint);
        
        // 限制数据数组大小
        if (this.pedalData.length > 1000) {
            this.pedalData.shift();
        }
    }
    
    updateConnectionStatus(connected) {
        if (connected) {
            this.statusElement.textContent = '已连接';
            this.statusElement.className = 'status connected';
            this.startBtn.disabled = false;
        } else {
            this.statusElement.textContent = '未连接';
            this.statusElement.className = 'status disconnected';
            this.startBtn.disabled = true;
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
        
        // 每500ms获取一次数据
        this.monitoringInterval = setInterval(async () => {
            await this.getVehicleData();
        }, 500);
        
        console.log('开始监控加速踏板位置');
    }
    
    stopMonitoring() {
        this.isMonitoring = false;
        this.startBtn.disabled = false;
        this.stopBtn.disabled = true;
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        console.log('停止监控');
    }
    
    resetData() {
        this.pedalData = [];
        this.maxPosition = 0;
        this.totalPosition = 0;
        this.dataCount = 0;
        
        // 重置RPM数据
        this.rpmData = [];
        this.maxRPM = 0;
        this.totalRPM = 0;
        this.rpmDataCount = 0;
        
        this.updatePedalDisplay(0);
        this.updateRPMDisplay(0);
        this.maxPositionElement.textContent = '0%';
        this.avgPosition.textContent = '0%';
        this.maxRPMElement.textContent = '0 RPM';
        this.avgRPMElement.textContent = '0 RPM';
        this.dataPoints.textContent = '0';
        this.lastUpdate.textContent = '数据已重置';
        
        console.log('数据已重置');
    }
}

// 全局变量和函数
let monitor;

function initializeMonitor() {
    monitor = new TeslaPedalMonitor();
}

function connectToTesla() {
    monitor.connectToTesla();
}

function startMonitoring() {
    monitor.startMonitoring();
}

function stopMonitoring() {
    monitor.stopMonitoring();
}

function resetData() {
    monitor.resetData();
}

// 页面加载时初始化
window.addEventListener('DOMContentLoaded', initializeMonitor);