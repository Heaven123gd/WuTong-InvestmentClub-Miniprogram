/** 
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux0730 (wechat)
 * Date: 2025-11-10 19:20:00 
 */

const cacheHelper = require('../../../../../helper/cache_helper.js');
const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');

Page({
	data: {
		list: [],
		total: 0,
		page: 1,
		size: 10,
		loading: false,
		noMore: false,
		points: 0
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		ProjectBiz.initPage(this);
	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady: function () { },

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: async function () {
		PassportBiz.loginSilenceMust(this);
		this._loadPoints();
		this._loadPointsHistory();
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

	_loadPoints: async function () {
		try {
			let pointsData = await cloudHelper.callCloudData('points/get_user_points', {}, { title: 'bar' });
			if (pointsData) {
				this.setData({
					points: pointsData.points || 0
				});
			}
		} catch (e) {
			console.error('加载积分失败:', e);
		}
	},

	_loadPointsHistory: async function () {
		if (this.data.loading) return;

		this.setData({ loading: true });

		try {
			let opts = {
				title: 'bar'
			};

			let result = await cloudHelper.callCloudData('points/get_points_history', {
				page: this.data.page,
				size: this.data.size
			}, opts);

			console.log('积分历史加载结果:', result);

			if (!result) {
				console.warn('积分历史查询返回空结果');
				this.setData({ loading: false });
				return;
			}

			let list = this.data.list;
			if (this.data.page == 1) {
				list = [];
			}

			// 格式化时间
			if (result.list && result.list.length > 0) {
				console.log('积分历史记录数:', result.list.length);
				result.list.forEach(item => {
					if (item.POINTS_HISTORY_ADD_TIME) {
						item.POINTS_HISTORY_ADD_TIME_STR = this._formatTime(item.POINTS_HISTORY_ADD_TIME);
					}
					// 格式化类型
					if (item.POINTS_HISTORY_TYPE === 0) {
						item.POINTS_HISTORY_TYPE_STR = '签到获得';
					} else if (item.POINTS_HISTORY_TYPE === 1) {
						item.POINTS_HISTORY_TYPE_STR = '其他';
					} else {
						item.POINTS_HISTORY_TYPE_STR = '未知类型';
					}
				});
				list = list.concat(result.list);
			} else {
				console.log('没有积分历史记录');
			}

			let noMore = list.length >= result.total;

			this.setData({
				list,
				total: result.total,
				noMore,
				loading: false
			});

		} catch (e) {
			console.error('加载积分历史失败:', e);
			pageHelper.showErrToast('加载积分历史失败');
			this.setData({ loading: false });
		}
	},

	_formatTime: function (timestamp) {
		if (!timestamp) return '';
		let date = new Date(timestamp * 1000);
		let year = date.getFullYear();
		let month = String(date.getMonth() + 1).padStart(2, '0');
		let day = String(date.getDate()).padStart(2, '0');
		let hours = String(date.getHours()).padStart(2, '0');
		let minutes = String(date.getMinutes()).padStart(2, '0');
		return `${year}-${month}-${day} ${hours}:${minutes}`;
	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh: async function () {
		this.setData({ page: 1 });
		await this._loadPoints();
		await this._loadPointsHistory();
		wx.stopPullDownRefresh();
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom: function () {
		if (!this.data.noMore && !this.data.loading) {
			this.setData({ page: this.data.page + 1 });
			this._loadPointsHistory();
		}
	},

	/**
	 * 用户点击右上角分享
	 */
	onShareAppMessage: function () {

	},

	url: function (e) {
		pageHelper.url(e, this);
	}
})

