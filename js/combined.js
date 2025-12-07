// combined.js - 合并所有验证相关代码

// ===== 1. VerificationSystem 类 =====
class VerificationSystem {
    constructor() {
        this.verificationState = {
            isVerifying: false,
            attempts: 0,
            maxAttempts: 5,
            lastAttempt: 0,
            cooldownTime: 5 * 60 * 1000,
            captchaVerified: false,
            captchaToken: null,
            verificationMode: 'hcaptcha',
            fallbackEnabled: false,
            hcaptchaLoaded: false
        };
        
        this.elements = {
            accessKeyInput: document.getElementById('accessKey'),
            togglePassword: document.getElementById('togglePassword'),
            verifyBtn: document.getElementById('verifyBtn'),
            btnText: document.getElementById('btnText'),
            loadingSpinner: document.getElementById('loadingSpinner'),
            statusMessage: document.getElementById('statusMessage'),
            verificationForm: document.getElementById('verificationForm')
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateButtonState();
        this.checkRateLimit();
    }
    
    // ... 这里只添加关键方法，保持文件较小 ...
    // 可以只复制 verification.js 中的核心方法
}

// ===== 2. HCaptchaIntegration 类 =====
class HCaptchaIntegration extends VerificationSystem {
    constructor() {
        super();
        
        // 简化：直接查找元素，不存储在 additionalElements 中
        this.hcaptchaContainer = document.getElementById('hcaptchaContainer');
        this.fallbackCaptchaContainer = document.getElementById('fallbackCaptchaContainer');
        this.fallbackNotice = document.getElementById('fallbackNotice');
        this.captchaModeIndicator = document.getElementById('captchaModeIndicator');
        this.switchCaptchaModeBtn = document.getElementById('switchCaptchaMode');
        
        this.verificationState.hcaptchaLoaded = false;
        
        // 延迟初始化
        setTimeout(() => {
            this.initHCaptcha();
            this.setupModeSwitchListeners();
        }, 100);
    }
    
    init() {
        super.init();
        // 延迟执行其他初始化
        setTimeout(() => {
            this.setupModeSwitchListeners();
            this.checkHCaptchaLoadStatus();
        }, 200);
    }
    
    setupModeSwitchListeners() {
        if (this.switchCaptchaModeBtn) {
            this.switchCaptchaModeBtn.addEventListener('click', () => {
                this.toggleVerificationMode();
            });
        }
    }
    
    initHCaptcha() {
        // 简化版本：直接检查网络状态
        if (!navigator.onLine) {
            this.switchToFallbackMode();
            return;
        }
        
        // 10秒后检查 hCaptcha 是否加载
        setTimeout(() => {
            if (!window.hcaptcha) {
                console.warn('hCaptcha 未加载，切换到备用模式');
                this.switchToFallbackMode();
            }
        }, 10000);
    }
    
    switchToFallbackMode() {
        this.verificationState.verificationMode = 'fallback';
        if (this.hcaptchaContainer) this.hcaptchaContainer.classList.add('hidden');
        if (this.fallbackCaptchaContainer) this.fallbackCaptchaContainer.classList.remove('hidden');
        if (this.fallbackNotice) this.fallbackNotice.classList.remove('hidden');
        if (this.captchaModeIndicator) this.captchaModeIndicator.textContent = '验证模式: 备用验证';
        if (this.switchCaptchaModeBtn) this.switchCaptchaModeBtn.textContent = '切换到 hCaptcha';
    }
    
    switchToHCaptchaMode() {
        if (!this.verificationState.hcaptchaLoaded) {
            this.showStatusMessage('hCaptcha 加载失败，无法切换到该模式', 'error');
            return;
        }
        
        this.verificationState.verificationMode = 'hcaptcha';
        if (this.hcaptchaContainer) this.hcaptchaContainer.classList.remove('hidden');
        if (this.fallbackCaptchaContainer) this.fallbackCaptchaContainer.classList.add('hidden');
        if (this.fallbackNotice) this.fallbackNotice.classList.add('hidden');
        if (this.captchaModeIndicator) this.captchaModeIndicator.textContent = '验证模式: hCaptcha';
        if (this.switchCaptchaModeBtn) this.switchCaptchaModeBtn.textContent = '切换到备用验证';
    }
    
    toggleVerificationMode() {
        if (this.verificationState.verificationMode === 'hcaptcha') {
            this.switchToFallbackMode();
        } else {
            this.switchToHCaptchaMode();
        }
    }
    
    onCaptchaVerified(token) {
        console.log('hCaptcha 验证成功');
        this.verificationState.captchaVerified = true;
        this.verificationState.captchaToken = token;
        this.updateButtonState();
    }
    
    onCaptchaExpired() {
        console.log('hCaptcha 验证过期');
        this.verificationState.captchaVerified = false;
        this.verificationState.captchaToken = null;
        this.updateButtonState();
    }
    
    onCaptchaError() {
        console.log('hCaptcha 验证错误');
        this.verificationState.captchaVerified = false;
        this.verificationState.captchaToken = null;
        this.updateButtonState();
    }
}

// ===== 3. 初始化代码 =====
document.addEventListener('DOMContentLoaded', function() {
    try {
        // 创建验证系统实例
        window.verificationSystem = new HCaptchaIntegration();
        
        // 定义 hCaptcha 全局回调
        window.onCaptchaVerified = function(token) {
            if (window.verificationSystem) {
                window.verificationSystem.onCaptchaVerified(token);
            }
        };
        
        window.onCaptchaExpired = function() {
            if (window.verificationSystem) {
                window.verificationSystem.onCaptchaExpired();
            }
        };
        
        window.onCaptchaError = function() {
            if (window.verificationSystem) {
                window.verificationSystem.onCaptchaError();
            }
        };
        
        console.log('验证系统初始化成功');
        
        // 如果 hCaptcha 没有加载，5秒后自动切换到备用模式
        setTimeout(() => {
            if (window.verificationSystem && !window.hcaptcha) {
                console.warn('hCaptcha 未加载，自动切换到备用模式');
                window.verificationSystem.switchToFallbackMode();
            }
        }, 5000);
        
    } catch (error) {
        console.error('初始化验证系统时出错:', error);
    }
});

// 导出到全局
if (typeof window !== 'undefined') {
    window.VerificationSystem = VerificationSystem;
    window.HCaptchaIntegration = HCaptchaIntegration;
}