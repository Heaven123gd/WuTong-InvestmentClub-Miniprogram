const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');
const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');

Page({
	/**
	 * 页面的初始数据
	 */
	data: {
		isLogin: false,
		isLoad: false,
		
		id: '',
		qa: null,
		
		// 评分
		rating: 0,
		ratingStars: [1, 2, 3, 4, 5]
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: function (options) {
		ProjectBiz.initPage(this);
		
		if (!PassportBiz.loginMustBackWin(this)) return;
		
		this.setData({
			isLogin: true,
			id: options.id
		});
		
		this._loadDetail();
	},

	/**
	 * 加载详情
	 */
	_loadDetail: async function () {
		try {
			let params = {
				id: this.data.id
			};
			
			let res = await cloudHelper.callCloudData('ai_qa/detail', params);
			
			this.setData({
				qa: res.data,
				rating: res.data.AI_QA_RATING || 0,
				isLoad: true
			});
		} catch (err) {
			console.error(err);
			pageHelper.showModal('加载失败', err.msg || err.message);
		}
	},

	/**
	 * 评分
	 */
	bindRatingTap: async function (e) {
		let rating = pageHelper.dataset(e, 'rating');
		
		try {
			let params = {
				id: this.data.id,
				rating
			};
			
			await cloudHelper.callCloudSumbit('ai_qa/rate', params);
			
			this.setData({
				rating,
				'qa.AI_QA_RATING': rating
			});
			
			pageHelper.showSuccToast('评分成功');
		} catch (err) {
			console.error(err);
		}
	},

	/**
	 * 收藏/取消收藏
	 */
	bindFavTap: async function () {
		try {
			let params = {
				id: this.data.id
			};
			
			let res = await cloudHelper.callCloudSumbit('ai_qa/toggle_fav', params);
			
			this.setData({
				'qa.AI_QA_IS_FAV': res.data.isFav
			});
			
			pageHelper.showSuccToast(res.data.message);
		} catch (err) {
			console.error(err);
		}
	},

	/**
	 * 复制问题
	 */
	bindCopyQuestionTap: function () {
		wx.setClipboardData({
			data: this.data.qa.AI_QA_QUESTION,
			success: () => {
				pageHelper.showSuccToast('问题已复制');
			}
		});
	},

	/**
	 * 复制回答
	 */
	bindCopyAnswerTap: function () {
		wx.setClipboardData({
			data: this.data.qa.AI_QA_ANSWER,
			success: () => {
				pageHelper.showSuccToast('回答已复制');
			}
		});
	},

	/**
	 * 删除记录
	 */
	bindDelTap: async function () {
		let callback = async () => {
			try {
				let params = {
					id: this.data.id
				};
				
				await cloudHelper.callCloudSumbit('ai_qa/del', params);
				
				pageHelper.showSuccToast('删除成功', 1500, () => {
					wx.navigateBack();
				});
			} catch (err) {
				console.error(err);
			}
		};
		
		pageHelper.showConfirm('确认删除该问答记录？', callback);
	}
});

