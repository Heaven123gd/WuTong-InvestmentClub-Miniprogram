const pageHelper = require('../../../../../../helper/page_helper.js');

module.exports = Behavior({
	/**
	 * 页面的初始数据
	 */
	data: {
		isLoad: false,
	},

	methods: {
		url: async function (e) {
			pageHelper.url(e, this);
		},

		bindCommListCmpt: function (e) {
			pageHelper.commListListener(this, e);
		},

		// 修改与展示状态菜单
		_getSearchMenu: function () {
			let sortItems = [];
			let sortMenus = [
				{ label: '全部', type: '', value: '' },
				{ label: '正常', type: 'status', value: 1 },
				{ label: '已屏蔽', type: 'status', value: 2 },
				{ label: '已删除', type: 'status', value: 0 },
			];
			
			this.setData({
				sortItems,
				sortMenus
			});
		}
	}
});

