/**
 * AI 助手介绍页面
 * 展示 AI 助手的功能、使用说明和技术信息
 */

Page({
	/**
	 * 页面的初始数据
	 */
	data: {
		// AI 基本信息
		aiInfo: {
			name: 'AI 智能助手',
			subtitle: '基于 Coze Bot 技术',
			avatar: '../../../images/AI.png',
			botId: '7572024338069815350',
			version: 'v1.0.0'
		}
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad(options) {
		console.log('AI 介绍页面加载');
	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady() {
		console.log('AI 介绍页面渲染完成');
	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow() {
		console.log('AI 介绍页面显示');
	},

	/**
	 * 生命周期函数--监听页面隐藏
	 */
	onHide() {
		console.log('AI 介绍页面隐藏');
	},

	/**
	 * 生命周期函数--监听页面卸载
	 */
	onUnload() {
		console.log('AI 介绍页面卸载');
	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh() {
		// 停止下拉刷新
		wx.stopPullDownRefresh();
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom() {
		// 暂无处理
	},

	/**
	 * 用户点击右上角分享
	 */
	onShareAppMessage() {
		return {
			title: 'AI 智能助手 - 您的智能对话伙伴',
			path: '/projects/club/pages/ai_qa/ai_intro/ai_intro',
			imageUrl: '../../../images/AI.png'
		};
	},

	/**
	 * 点击"开始对话"按钮
	 * 返回到 AI 问答页面
	 */
	goToChat() {
		// 获取页面栈
		const pages = getCurrentPages();
		
		// 检查页面栈中是否已有 AI 问答页面
		const aiQaPageIndex = pages.findIndex(page => {
			return page.route === 'projects/club/pages/ai_qa/index/ai_qa_index';
		});

		if (aiQaPageIndex !== -1) {
			// 如果已有 AI 问答页面，直接返回
			const delta = pages.length - aiQaPageIndex - 1;
			wx.navigateBack({
				delta: delta,
				success: () => {
					console.log('✅ 返回到 AI 问答页面');
				},
				fail: (err) => {
					console.error('❌ 返回失败:', err);
					// 如果返回失败，尝试重新跳转
					this.navigateToAiQa();
				}
			});
		} else {
			// 如果没有 AI 问答页面，跳转到新页面
			this.navigateToAiQa();
		}
	},

	/**
	 * 跳转到 AI 问答页面
	 */
	navigateToAiQa() {
		wx.redirectTo({
			url: '/projects/club/pages/ai_qa/index/ai_qa_index',
			success: () => {
				console.log('✅ 跳转到 AI 问答页面');
			},
			fail: (err) => {
				console.error('❌ 跳转失败:', err);
				wx.showToast({
					title: '跳转失败',
					icon: 'error',
					duration: 2000
				});
			}
		});
	}
});

