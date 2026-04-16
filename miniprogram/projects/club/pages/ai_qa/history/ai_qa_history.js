const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');
const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const behavior = require('./ai_qa_history_bh.js');

Page({
	behaviors: [behavior],

	/**
	 * 页面的初始数据
	 */
	data: {
		isLogin: false,
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: function (options) {
		ProjectBiz.initPage(this);
		
		if (!PassportBiz.loginMustBackWin(this)) return;
		
		this.setData({
			isLogin: true
		});
		
		this._getSearchMenu();
	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: function () {
		
	},

	/**
	 * 点击会话 - 跳转到对话页面
	 */
	bindConversationTap: function (e) {
		let conversationId = pageHelper.dataset(e, 'id');
		wx.navigateTo({
			url: '../index/ai_qa_index?conversationId=' + conversationId
		});
	},

	/**
	 * 重命名会话
	 */
	bindRenameTap: async function (e) {
		let idx = pageHelper.dataset(e, 'idx');
		let conversationId = pageHelper.dataset(e, 'id');
		let currentTitle = pageHelper.dataset(e, 'title');

		wx.showModal({
			title: '重命名会话',
			editable: true,
			placeholderText: '请输入新的会话标题',
			content: currentTitle,
			success: async (res) => {
				if (res.confirm && res.content) {
					try {
						let params = {
							conversationId: conversationId,
							title: res.content.trim()
						};

						await cloudHelper.callCloudSumbit('ai_conversation/update_title', params, {
							title: '保存中'
						});

						// 更新列表
						let dataList = this.data.dataList;
						dataList.list[idx].CONVERSATION_TITLE = res.content.trim();
						this.setData({
							dataList
						});

						pageHelper.showSuccToast('重命名成功');
					} catch (err) {
						console.error(err);
						pageHelper.showModal('重命名失败');
					}
				}
			}
		});
	},

	/**
	 * 删除会话
	 */
	bindDelTap: async function (e) {
		let callback = async () => {
			let idx = pageHelper.dataset(e, 'idx');
			let conversationId = pageHelper.dataset(e, 'id');

			try {
				let params = { conversationId };
				await cloudHelper.callCloudSumbit('ai_conversation/delete', params, {
					title: '删除中'
				});

				// 从列表中移除
				let dataList = this.data.dataList;
				dataList.list.splice(idx, 1);
				dataList.total--;
				this.setData({
					dataList
				});

				pageHelper.showSuccToast('删除成功');
			} catch (err) {
				console.error(err);
				pageHelper.showModal('删除失败');
			}
		};

		pageHelper.showConfirm('确认删除该会话？会话中的所有消息也将被删除', callback);
	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh: function () {
		this.selectComponent('#cmpt-comm-list').reload();
		wx.stopPullDownRefresh();
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom: function () {
		this.selectComponent('#cmpt-comm-list').loadMore();
	}
});

