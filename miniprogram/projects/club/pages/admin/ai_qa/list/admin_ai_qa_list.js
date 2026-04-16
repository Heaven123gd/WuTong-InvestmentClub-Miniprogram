const ProjectBiz = require('../../../../biz/project_biz.js');
const AdminBiz = require('../../../../../../comm/biz/admin_biz.js');
const pageHelper = require('../../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../../helper/cloud_helper.js');
const behavior = require('./admin_ai_qa_list_bh.js');

Page({
	behaviors: [behavior],

	/**
	 * 页面的初始数据
	 */
	data: {
		route: 'admin',
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: function (options) {
		ProjectBiz.initPage(this);
		
		if (!AdminBiz.isAdmin(this)) return;
		
		this._getSearchMenu();
	},

	/**
	 * 查看详情
	 */
	bindDetailTap: function (e) {
		let id = pageHelper.dataset(e, 'id');
		wx.navigateTo({
			url: '../detail/admin_ai_qa_detail?id=' + id
		});
	},

	/**
	 * 删除记录
	 */
	bindDelTap: async function (e) {
		let callback = async () => {
			let idx = pageHelper.dataset(e, 'idx');
			let id = pageHelper.dataset(e, 'id');
			
			try {
				let params = { id };
				await cloudHelper.callCloudSumbit('admin/ai_qa_del', params);
				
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
			}
		};
		
		pageHelper.showConfirm('确认删除该问答记录？', callback);
	},

	/**
	 * 修改状态
	 */
	bindStatusTap: async function (e) {
		let idx = pageHelper.dataset(e, 'idx');
		let id = pageHelper.dataset(e, 'id');
		let status = pageHelper.dataset(e, 'status');
		
		try {
			let params = { id, status };
			let res = await cloudHelper.callCloudSumbit('admin/ai_qa_status', params);
			
			// 更新列表
			let dataList = this.data.dataList;
			dataList.list[idx].AI_QA_STATUS = status;
			dataList.list[idx].statusDesc = res.data.statusDesc;
			this.setData({
				dataList
			});
			
			pageHelper.showSuccToast(res.data.message);
		} catch (err) {
			console.error(err);
		}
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

