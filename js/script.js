// 确保在全局作用域中
if (typeof window.verificationSystem === 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        try {
            // 检查必要的 DOM 元素是否存在
            const requiredElements = [
                'accessKey',
                'verifyBtn',
                'hcaptchaContainer',
                'fallbackCaptchaContainer'
            ];
            
            let allElementsExist = true;
            requiredElements.forEach(id => {
                if (!document.getElementById(id)) {
                    console.error(`必需的元素 ${id} 未找到`);
                    allElementsExist = false;
                }
            });
            
            if (allElementsExist) {
                // 创建验证系统实例
                window.verificationSystem = new HCaptchaIntegration();
                
                console.log('验证系统初始化完成');
            } else {
                console.error('必需的 DOM 元素缺失，无法初始化验证系统');
            }
        } catch (error) {
            console.error('初始化验证系统时出错:', error);
        }
    });
} else {
    console.warn('verificationSystem 已经初始化');
}