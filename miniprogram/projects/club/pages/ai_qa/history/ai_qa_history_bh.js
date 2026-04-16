const pageHelper = require('../../../../../helper/page_helper.js');

module.exports = Behavior({
	/**
	 * 页面的初始数据
	 */
	data: {
		isLoad: false,
	},

	methods: {
		/**
		 * 生命周期函数--监听页面初次渲染完成
		 */
		onReady: function () {

		},

		/**
		 * 生命周期函数--监听页面显示
		 */
		onShow: function () {

		},

		/**
		 * 生命周期函数--监听页面隐藏
		 */
		onHide: function () {

		},

		/**
		 * 生命周期函数--监听页面卸载
		 */
		onUnload: function () {

		},

		url: async function (e) {
			pageHelper.url(e, this);
		},

		bindCommListCmpt: function (e) {
			pageHelper.commListListener(this, e);
		},

		// 修改与展示状态菜单
		_getSearchMenu: function () {
			let sortItems = [
				{ label: '最新', type: 'sort', value: 'new' },
				{ label: '最早', type: 'sort', value: 'old' },
			];
			let sortMenus = [
				{ label: '全部', type: '', value: '' },
				{ label: '正常', type: 'status', value: 1 },
				{ label: '已归档', type: 'status', value: 2 },
			];

			this.setData({
				sortItems,
				sortMenus,
				_params: {
					route: 'ai_conversation/my_list'
				}
			});
		}
	}
});

