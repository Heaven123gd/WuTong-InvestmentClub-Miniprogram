const behavior = require('../../../../../comm/behavior/about_bh.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const projectSetting = require('../../../public/project_setting.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');
const pageHelper = require('../../../../../helper/page_helper.js');

Page({

	behaviors: [behavior],

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		ProjectBiz.initPage(this);

		if (options && options.key) {
			if (options.key === 'SETUP_GROUP') {
				let ok = await PassportBiz.loginSilenceMust(this);
				if (!ok) {
					let retUrl = encodeURIComponent(pageHelper.getCurrentPageUrlWithArgs());
					let url = pageHelper.fmtURLByPID('/pages/my/reg/my_reg') + '?retUrl=' + retUrl;
					wx.redirectTo({ url });
					return;
				}
			}
			this._loadDetail(options.key, projectSetting.SETUP_CONTENT_ITEMS);
		}
	},

})
