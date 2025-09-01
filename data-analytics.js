class PedalDataAnalytics {
    constructor() {
        this.sessionData = [];
        this.startTime = null;
        this.isRecording = false;
    }
    
    startRecording() {
        this.startTime = Date.now();
        this.isRecording = true;
        this.sessionData = [];
        console.log('开始记录数据');
    }
    
    stopRecording() {
        this.isRecording = false;
        console.log('停止记录数据');
    }
    
    recordDataPoint(pedalPosition, rpm = null) {
        if (!this.isRecording) return;
        
        const dataPoint = {
            timestamp: Date.now(),
            relativeTime: Date.now() - this.startTime,
            pedalPosition: pedalPosition,
            date: new Date().toISOString()
        };
        
        if (rpm !== null) {
            dataPoint.rpm = rpm;
        }
        
        this.sessionData.push(dataPoint);
    }
    
    getAnalytics() {
        if (this.sessionData.length === 0) {
            return null;
        }
        
        const positions = this.sessionData.map(d => d.pedalPosition);
        const times = this.sessionData.map(d => d.relativeTime);
        const rpms = this.sessionData.filter(d => d.rpm !== undefined).map(d => d.rpm);
        
        const analytics = {
            sessionDuration: Math.max(...times),
            totalDataPoints: this.sessionData.length,
            averagePosition: this.calculateAverage(positions),
            maxPosition: Math.max(...positions),
            minPosition: Math.min(...positions),
            standardDeviation: this.calculateStandardDeviation(positions),
            pedalPressEvents: this.countPedalPresses(),
            timeInZones: this.calculateTimeInZones(),
            smoothnessScore: this.calculateSmoothnessScore()
        };
        
        // 添加RPM统计
        if (rpms.length > 0) {
            analytics.rpm = {
                average: this.calculateAverage(rpms),
                max: Math.max(...rpms),
                min: Math.min(...rpms),
                standardDeviation: this.calculateStandardDeviation(rpms)
            };
        }
        
        return analytics;
    }
    
    calculateAverage(values) {
        return values.reduce((sum, val) => sum + val, 0) / values.length;
    }
    
    calculateStandardDeviation(values) {
        const avg = this.calculateAverage(values);
        const squaredDiffs = values.map(val => Math.pow(val - avg, 2));
        return Math.sqrt(this.calculateAverage(squaredDiffs));
    }
    
    countPedalPresses() {
        let pressCount = 0;
        let wasPressed = false;
        
        for (const point of this.sessionData) {
            const isPressed = point.pedalPosition > 5; // 阈值5%
            
            if (isPressed && !wasPressed) {
                pressCount++;
            }
            
            wasPressed = isPressed;
        }
        
        return pressCount;
    }
    
    calculateTimeInZones() {
        const zones = {
            idle: 0,      // 0-5%
            light: 0,     // 5-25%
            moderate: 0,  // 25-50%
            heavy: 0,     // 50-75%
            aggressive: 0 // 75-100%
        };
        
        for (const point of this.sessionData) {
            const pos = point.pedalPosition;
            
            if (pos <= 5) zones.idle++;
            else if (pos <= 25) zones.light++;
            else if (pos <= 50) zones.moderate++;
            else if (pos <= 75) zones.heavy++;
            else zones.aggressive++;
        }
        
        const total = this.sessionData.length;
        return {
            idle: Math.round((zones.idle / total) * 100),
            light: Math.round((zones.light / total) * 100),
            moderate: Math.round((zones.moderate / total) * 100),
            heavy: Math.round((zones.heavy / total) * 100),
            aggressive: Math.round((zones.aggressive / total) * 100)
        };
    }
    
    calculateSmoothnessScore() {
        if (this.sessionData.length < 2) return 100;
        
        let totalVariation = 0;
        
        for (let i = 1; i < this.sessionData.length; i++) {
            const variation = Math.abs(
                this.sessionData[i].pedalPosition - this.sessionData[i-1].pedalPosition
            );
            totalVariation += variation;
        }
        
        const avgVariation = totalVariation / (this.sessionData.length - 1);
        const smoothnessScore = Math.max(0, 100 - avgVariation * 2);
        
        return Math.round(smoothnessScore);
    }
    
    exportToCSV() {
        if (this.sessionData.length === 0) {
            alert('没有数据可导出');
            return;
        }
        
        const hasRPM = this.sessionData.some(point => point.rpm !== undefined);
        const headers = hasRPM 
            ? ['时间戳', '相对时间(ms)', '踏板位置(%)', 'RPM', '日期时间']
            : ['时间戳', '相对时间(ms)', '踏板位置(%)', '日期时间'];
            
        const csvContent = [
            headers.join(','),
            ...this.sessionData.map(point => {
                const row = [
                    point.timestamp,
                    point.relativeTime,
                    point.pedalPosition.toFixed(2)
                ];
                
                if (hasRPM) {
                    row.push(point.rpm ? point.rpm.toFixed(0) : '');
                }
                
                row.push(point.date);
                return row.join(',');
            })
        ].join('\n');
        
        this.downloadFile(csvContent, 'tesla-monitor-data.csv', 'text/csv');
    }
    
    exportToJSON() {
        if (this.sessionData.length === 0) {
            alert('没有数据可导出');
            return;
        }
        
        const exportData = {
            sessionInfo: {
                startTime: this.startTime,
                duration: Date.now() - this.startTime,
                dataPoints: this.sessionData.length
            },
            analytics: this.getAnalytics(),
            data: this.sessionData
        };
        
        const jsonContent = JSON.stringify(exportData, null, 2);
        this.downloadFile(jsonContent, 'tesla-monitor-data.json', 'application/json');
    }
    
    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        URL.revokeObjectURL(url);
    }
    
    generateReport() {
        const analytics = this.getAnalytics();
        if (!analytics) {
            alert('没有数据可分析');
            return;
        }
        
        return `
# 特斯拉加速踏板分析报告

## 会话概览
- **持续时间**: ${(analytics.sessionDuration / 1000 / 60).toFixed(1)} 分钟
- **数据点数**: ${analytics.totalDataPoints}
- **平均更新频率**: ${(analytics.totalDataPoints / (analytics.sessionDuration / 1000)).toFixed(1)} 次/秒

## 踏板使用统计
- **平均位置**: ${analytics.averagePosition.toFixed(1)}%
- **最大位置**: ${analytics.maxPosition.toFixed(1)}%
- **最小位置**: ${analytics.minPosition.toFixed(1)}%
- **标准差**: ${analytics.standardDeviation.toFixed(1)}%

${analytics.rpm ? `## 电机转速统计
- **平均转速**: ${analytics.rpm.average.toFixed(0)} RPM
- **最大转速**: ${analytics.rpm.max.toFixed(0)} RPM
- **最小转速**: ${analytics.rpm.min.toFixed(0)} RPM
- **转速标准差**: ${analytics.rpm.standardDeviation.toFixed(0)} RPM` : ''}

## 驾驶行为分析
- **踏板按压次数**: ${analytics.pedalPressEvents}
- **操作平滑度**: ${analytics.smoothnessScore}%

## 时间分布
- **怠速 (0-5%)**: ${analytics.timeInZones.idle}%
- **轻踩 (5-25%)**: ${analytics.timeInZones.light}%
- **中等 (25-50%)**: ${analytics.timeInZones.moderate}%
- **重踩 (50-75%)**: ${analytics.timeInZones.heavy}%
- **激进 (75-100%)**: ${analytics.timeInZones.aggressive}%

## 驾驶建议
${this.generateDrivingAdvice(analytics)}
        `;
    }
    
    generateDrivingAdvice(analytics) {
        let advice = [];
        
        if (analytics.smoothnessScore < 70) {
            advice.push('- 建议更平缓地操作加速踏板，避免急促的变化');
        }
        
        if (analytics.timeInZones.aggressive > 10) {
            advice.push('- 减少激进加速，有助于提升能效和延长车辆寿命');
        }
        
        if (analytics.averagePosition > 40) {
            advice.push('- 平均踏板位置较高，考虑采用更节能的驾驶方式');
        }
        
        if (analytics.pedalPressEvents > analytics.sessionDuration / 1000 / 10) {
            advice.push('- 频繁的踏板操作可能影响驾驶平滑度');
        }
        
        if (advice.length === 0) {
            advice.push('- 驾驶习惯良好，继续保持！');
        }
        
        return advice.join('\n');
    }
}

// 集成数据分析的最终监控类
class FullFeaturedTeslaPedalMonitor extends ChartEnabledTeslaPedalMonitor {
    constructor() {
        super();
        this.analytics = new PedalDataAnalytics();
    }
    
    startMonitoring() {
        super.startMonitoring();
        this.analytics.startRecording();
    }
    
    stopMonitoring() {
        super.stopMonitoring();
        this.analytics.stopRecording();
        
        // 显示分析结果
        this.showAnalyticsModal();
    }
    
    updatePedalDisplay(position) {
        super.updatePedalDisplay(position);
        this.analytics.recordDataPoint(position);
    }
    
    updateRPMDisplay(rpm) {
        super.updateRPMDisplay(rpm);
        // RPM数据已在updateStatistics中记录
    }
    
    resetData() {
        super.resetData();
        this.analytics = new PedalDataAnalytics();
    }
    
    showAnalyticsModal() {
        const analytics = this.analytics.getAnalytics();
        if (!analytics) return;
        
        const report = this.analytics.generateReport();
        
        // 创建模态窗口显示分析结果
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white;
            color: black;
            padding: 30px;
            border-radius: 10px;
            max-width: 600px;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        `;
        
        content.innerHTML = `
            <h2>驾驶分析报告</h2>
            <pre style="white-space: pre-wrap; font-family: inherit;">${report}</pre>
            <div style="margin-top: 20px; text-align: center;">
                <button onclick="analytics.exportToCSV()" style="margin: 5px; padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 5px; cursor: pointer;">导出CSV</button>
                <button onclick="analytics.exportToJSON()" style="margin: 5px; padding: 10px 20px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer;">导出JSON</button>
                <button onclick="this.parentElement.parentElement.parentElement.remove()" style="margin: 5px; padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer;">关闭</button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // 点击背景关闭模态窗口
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
}

// 导出函数供HTML使用
function exportCSV() {
    if (monitor && monitor.analytics) {
        monitor.analytics.exportToCSV();
    }
}

function exportJSON() {
    if (monitor && monitor.analytics) {
        monitor.analytics.exportToJSON();
    }
}

function showReport() {
    if (monitor && monitor.analytics) {
        monitor.showAnalyticsModal();
    }
}

// 更新全局初始化函数
function initializeMonitor() {
    monitor = new FullFeaturedTeslaPedalMonitor();
    
    setTimeout(() => {
        monitor.initializeChart();
    }, 100);
}