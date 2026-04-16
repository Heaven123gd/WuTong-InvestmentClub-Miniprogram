/**
 * 积分排行榜页面
 * Ver : CCMiniCloud Framework 2.0.1
 * Date: 2025-11-10
 */

const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');

Page({
	data: {
		rankList: [],  // 排行榜列表
		myUser: {},    // 当前用户信息
		myRank: 0,     // 当前用户排名
		page: 1,
		size: 30,
		loading: false,
		noMore: false,
		skin: {}
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		ProjectBiz.initPage(this);
	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: async function () {
		PassportBiz.loginSilenceMust(this);
		this.setData({ page: 1, rankList: [], noMore: false });
		await this._loadRankList();
		await this._loadMyRank();
	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh: async function () {
		this.setData({ page: 1, rankList: [], noMore: false });
		await this._loadRankList();
		await this._loadMyRank();
		wx.stopPullDownRefresh();
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom: async function () {
		if (this.data.loading || this.data.noMore) {
			return;
		}
		this.setData({ page: this.data.page + 1 });
		await this._loadRankList();
	},

	/**
	 * 加载排行榜列表
	 */
	_loadRankList: async function () {
		if (this.data.loading) {
			return;
		}

		this.setData({ loading: true });

		try {
			let opts = {
				showLoading: this.data.page === 1,
				loadingTitle: '加载中...'
			};

			let result = await cloudHelper.callCloudData('points/get_points_rank', {
				page: this.data.page,
				size: this.data.size
			}, opts);

			console.log('排行榜加载结果:', result);

			if (!result) {
				this.setData({ loading: false });
				return;
			}

			let rankList = this.data.rankList;
			if (result.list && result.list.length > 0) {
				rankList = rankList.concat(result.list);
				console.log('排行榜记录数:', result.list.length);
			}

			let noMore = !result.list || result.list.length < this.data.size;
			this.setData({
				rankList: rankList,
				noMore: noMore,
				loading: false
			});

		} catch (e) {
			console.error('加载排行榜失败:', e);
			this.setData({ loading: false });
			pageHelper.showErrorToast('加载排行榜失败');
		}
	},

	/**
	 * 加载当前用户的排名
	 */
	_loadMyRank: async function () {
		try {
			let result = await cloudHelper.callCloudData('points/get_user_rank', {}, {
				showLoading: false
			});

			console.log('用户排名结果:', result);

			if (result) {
				this.setData({
					myUser: result.user || {},
					myRank: result.rank || 0
				});
			}

		} catch (e) {
			console.error('加载用户排名失败:', e);
		}
	}
});

