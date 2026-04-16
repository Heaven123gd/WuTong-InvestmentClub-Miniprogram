/**
 * Coze API 配置测试工具
 * 用于快速验证 Coze API 配置是否正确
 * 
 * 使用方法：
 * 1. 在微信开发者工具的控制台中运行此文件
 * 2. 或者在任意页面的 onLoad 中临时调用 testCozeConfig()
 * 
 * Ver: 1.0.0
 * Date: 2025-11-12
 */

const CozeConfig = require('./coze_config.js');

/**
 * 测试 Coze API 配置
 */
function testCozeConfig() {
	console.log('========== Coze API 配置测试 ==========');
	
	// 1. 检查配置完整性
	console.log('\n1. 配置完整性检查：');
	console.log('   apiKey:', CozeConfig.apiKey ? '✅ 已配置' : '❌ 未配置');
	console.log('   workflowId:', CozeConfig.workflowId ? '✅ 已配置' : '❌ 未配置');
	console.log('   workflowRunUrl:', CozeConfig.workflowRunUrl ? '✅ 已配置' : '❌ 未配置');
	
	// 2. 检查配置格式
	console.log('\n2. 配置格式检查：');
	
	if (CozeConfig.apiKey) {
		if (CozeConfig.apiKey.startsWith('pat_')) {
			console.log('   apiKey 格式: ✅ 正确（以 pat_ 开头）');
		} else {
			console.log('   apiKey 格式: ⚠️  可能不正确（应以 pat_ 开头）');
		}
	}
	
	if (CozeConfig.workflowId) {
		if (/^\d+$/.test(CozeConfig.workflowId)) {
			console.log('   workflowId 格式: ✅ 正确（纯数字）');
		} else {
			console.log('   workflowId 格式: ⚠️  可能不正确（应为纯数字）');
		}
	}
	
	if (CozeConfig.workflowRunUrl) {
		if (CozeConfig.workflowRunUrl.startsWith('https://api.coze.cn')) {
			console.log('   workflowRunUrl 格式: ✅ 正确');
		} else {
			console.log('   workflowRunUrl 格式: ⚠️  可能不正确');
		}
	}
	
	// 3. 检查超时配置
	console.log('\n3. 超时配置检查：');
	console.log('   timeout:', CozeConfig.timeout + 'ms', 
		CozeConfig.timeout >= 10000 ? '✅ 合理' : '⚠️  可能过短');
	
	// 4. 输出完整配置（隐藏敏感信息）
	console.log('\n4. 完整配置（敏感信息已隐藏）：');
	console.log({
		apiKey: CozeConfig.apiKey ? CozeConfig.apiKey.substring(0, 10) + '...' : '未配置',
		workflowId: CozeConfig.workflowId,
		botId: CozeConfig.botId || '未配置',
		baseUrl: CozeConfig.baseUrl,
		workflowRunUrl: CozeConfig.workflowRunUrl,
		conversationUrl: CozeConfig.conversationUrl,
		timeout: CozeConfig.timeout,
		stream: CozeConfig.stream
	});
	
	console.log('\n========== 测试完成 ==========\n');
	
	// 返回测试结果
	return {
		isValid: !!(CozeConfig.apiKey && CozeConfig.workflowId && CozeConfig.workflowRunUrl),
		config: CozeConfig
	};
}

/**
 * 测试 Coze API 连接
 * 注意：此函数需要在小程序环境中运行
 */
function testCozeConnection(testQuestion = '你好') {
	console.log('========== Coze API 连接测试 ==========');
	console.log('测试问题:', testQuestion);
	
	return new Promise((resolve, reject) => {
		wx.request({
			url: CozeConfig.workflowRunUrl,
			method: 'POST',
			timeout: CozeConfig.timeout,
			header: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${CozeConfig.apiKey}`
			},
			data: {
				workflow_id: CozeConfig.workflowId,
				parameters: {
					query: testQuestion,
					user_id: 'test_user'
				}
			},
			success: (res) => {
				console.log('\n✅ API 调用成功！');
				console.log('HTTP 状态码:', res.statusCode);
				console.log('响应数据:', res.data);
				
				if (res.statusCode === 200 && res.data.code === 0) {
					console.log('\n✅ API 返回成功！');
					console.log('返回数据类型:', typeof res.data.data);
					console.log('返回数据:', res.data.data);
					resolve(res.data);
				} else {
					console.log('\n❌ API 返回错误！');
					console.log('错误代码:', res.data.code);
					console.log('错误信息:', res.data.msg);
					reject(new Error(res.data.msg || 'API调用失败'));
				}
			},
			fail: (err) => {
				console.log('\n❌ API 调用失败！');
				console.log('错误信息:', err);
				reject(err);
			},
			complete: () => {
				console.log('\n========== 测试完成 ==========\n');
			}
		});
	});
}

module.exports = {
	testCozeConfig,
	testCozeConnection
};

