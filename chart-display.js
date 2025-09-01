class PedalChart {
    constructor(canvasId, type = 'pedal') {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.data = [];
        this.maxDataPoints = 100;
        this.animationId = null;
        this.type = type; // 'pedal' 或 'rpm'
        
        this.setupCanvas();
        this.startAnimation();
    }
    
    setupCanvas() {
        // 设置canvas尺寸
        this.canvas.width = 600;
        this.canvas.height = 200;
        
        // 设置样式
        this.canvas.style.border = '2px solid rgba(255, 255, 255, 0.3)';
        this.canvas.style.borderRadius = '10px';
        this.canvas.style.background = 'rgba(255, 255, 255, 0.1)';
    }
    
    addDataPoint(value, timestamp = Date.now()) {
        this.data.push({
            value: value,
            timestamp: timestamp
        });
        
        // 保持数据点数量在限制内
        if (this.data.length > this.maxDataPoints) {
            this.data.shift();
        }
    }
    
    draw() {
        const ctx = this.ctx;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // 清空画布
        ctx.clearRect(0, 0, width, height);
        
        if (this.data.length < 2) return;
        
        // 绘制网格线
        this.drawGrid(ctx, width, height);
        
        // 绘制数据线
        this.drawDataLine(ctx, width, height);
        
        // 绘制标签
        this.drawLabels(ctx, width, height);
    }
    
    drawGrid(ctx, width, height) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        
        // 水平网格线
        for (let i = 0; i <= 10; i++) {
            const y = (height / 10) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        
        // 垂直网格线
        for (let i = 0; i <= 10; i++) {
            const x = (width / 10) * i;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }
    }
    
    drawDataLine(ctx, width, height) {
        if (this.data.length < 2) return;
        
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        // 创建渐变填充
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, 'rgba(0, 255, 136, 0.3)');
        gradient.addColorStop(1, 'rgba(0, 255, 136, 0.05)');
        
        ctx.beginPath();
        
        // 绘制数据线
        const maxValue = this.type === 'rpm' ? 16000 : 100;
        
        for (let i = 0; i < this.data.length; i++) {
            const x = (i / (this.data.length - 1)) * width;
            const y = height - (this.data[i].value / maxValue) * height;
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        
        ctx.stroke();
        
        // 填充区域
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
    }
    
    drawLabels(ctx, width, height) {
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        
        if (this.type === 'pedal') {
            // Y轴标签 (百分比)
            for (let i = 0; i <= 10; i++) {
                const y = height - (height / 10) * i;
                const percentage = i * 10;
                ctx.fillText(`${percentage}%`, 5, y - 5);
            }
            
            // 当前值标签
            if (this.data.length > 0) {
                const currentValue = this.data[this.data.length - 1].value;
                ctx.font = 'bold 14px Arial';
                ctx.fillStyle = '#00ff88';
                ctx.fillText(`当前: ${Math.round(currentValue)}%`, width - 80, 20);
            }
        } else if (this.type === 'rpm') {
            // Y轴标签 (RPM)
            const maxRPM = 16000;
            for (let i = 0; i <= 10; i++) {
                const y = height - (height / 10) * i;
                const rpm = (i * maxRPM) / 10;
                ctx.fillText(`${Math.round(rpm)}`, 5, y - 5);
            }
            
            // 当前值标签
            if (this.data.length > 0) {
                const currentValue = this.data[this.data.length - 1].value;
                ctx.font = 'bold 14px Arial';
                ctx.fillStyle = '#44aaff';
                ctx.fillText(`当前: ${Math.round(currentValue)} RPM`, width - 120, 20);
            }
        }
    }
    
    startAnimation() {
        const animate = () => {
            this.draw();
            this.animationId = requestAnimationFrame(animate);
        };
        animate();
    }
    
    stopAnimation() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    clear() {
        this.data = [];
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
}

// 集成图表的增强监控类
class ChartEnabledTeslaPedalMonitor extends EnhancedTeslaPedalMonitor {
    constructor() {
        super();
        this.pedalChart = null;
        this.rpmChart = null;
    }
    
    initializeChart() {
        const pedalChartCanvas = document.getElementById('pedalChart');
        const rpmChartCanvas = document.getElementById('rpmChart');
        
        if (pedalChartCanvas) {
            this.pedalChart = new PedalChart('pedalChart', 'pedal');
        }
        
        if (rpmChartCanvas) {
            this.rpmChart = new PedalChart('rpmChart', 'rpm');
        }
    }
    
    updatePedalDisplay(position) {
        super.updatePedalDisplay(position);
        
        // 更新踏板图表
        if (this.pedalChart) {
            this.pedalChart.addDataPoint(position);
        }
    }
    
    updateRPMDisplay(rpm) {
        super.updateRPMDisplay(rpm);
        
        // 更新RPM图表
        if (this.rpmChart) {
            this.rpmChart.addDataPoint(rpm);
        }
    }
    
    resetData() {
        super.resetData();
        
        // 清空图表
        if (this.pedalChart) {
            this.pedalChart.clear();
        }
        if (this.rpmChart) {
            this.rpmChart.clear();
        }
    }
}

// 更新全局初始化函数
function initializeMonitor() {
    monitor = new ChartEnabledTeslaPedalMonitor();
    
    // 等待DOM完全加载后初始化图表
    setTimeout(() => {
        monitor.initializeChart();
    }, 100);
}