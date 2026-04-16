

module.exports = { //club 
	PROJECT_COLOR: '#1ad7b9',
	NAV_COLOR: '#ffffff',
	NAV_BG: '#1ad7b9',


	// setup
	SETUP_CONTENT_ITEMS: [
		{ title: '关于我们', key: 'SETUP_CONTENT_ABOUT' },
		{ title: '用户使用协议', key: 'SETUP_YS' },
		{ title: '会员群', key: 'SETUP_GROUP' },
		{ title: '活动群', key: 'ACTIVITY_GROUP'}
	],

	// 用户
	USER_REG_CHECK: false,
	USER_FIELDS: [
		//{ mark: 'wechatid', title: '微信号', type: 'text', must: true, max: 50, desc: '请如实填写，后续邀请您加入会员群' },
		{ mark: 'company', title: '公司', type: 'text', must: true, max: 50, desc: '请填写您所在的公司名称' },
		{ mark: 'position', title: '职位', type: 'text', must: true, max: 30, desc: '请填写您的职位/岗位' },
		{ mark: 'investment_duration', title: '目前您在二级市场投资时长多久', type: 'select', must: true, selectOptions: ['小于一年', '1-3年', '3-6年', '6年以上'] },
		{ mark: 'is_fudan', title: '是否为复旦学生/校友', type: 'radio', must: true, selectOptions: ['是', '否'] },
		{ mark: 'fudan_project', title: '就读项目', type: 'select', must: true, selectOptions: ['MBA','MPAcc','港大-复旦IMBA','BI-复旦MBA','EMBA','DBA','EE','本硕博','其他项目'], desc: '请选择您的就读项目', ext: { condition: { field: 'is_fudan', value: '是' } } },
		{ mark: 'fudan_other_project', title: '其他项目', type: 'text', must: true, max:30, desc: '请输入您的具体项目', ext: {condition:{"field": "fudan_project", "value": '其他项目' } } },
		{ mark: 'fudan_grade', title: '年级', type: 'select', must: true, selectOptions: ['2026', '2025', '2024', '2023', '2022', '2021','2020','2019','2018','2017','2016','2015','2014','2013','2012','2011','其他年级'], desc: '请选择您的入学年级', ext: { condition: { field: 'is_fudan', value: '是' } } },
		{ mark: 'club_intention', title: '您是否有兴趣加入我们核心理事团队', type: 'radio', must: true, selectOptions: ['是', '否'] },
		{ mark: 'club_department', title: '您希望加入的部门', type: 'select', must: true, selectOptions: ['投研部(金融背景/二级市场投资经验)','活动部(策划/剪辑/控场)','宣传推广部(新媒体/品牌)','海外研学部(英文/国际研学)','财务部(财务管理/合规管理)','人力资源部(组织文化/人事)', 'IT部(AI+金融科技)'], ext: { condition: { field: 'club_intention', value: '是' } } },
		{ mark: 'club_source', title: '您从哪个渠道了解到我们俱乐部？', type: 'select', must: true, selectOptions: ['复旦管院官方渠道','海报宣传','参加活动', '同学推荐', '其他'] }
	],
	USER_FIELDS_OPTIONAL: [
		{ mark: 'Zodiac', title: '星座', type: 'select', must: false, selectOptions:['水瓶座','双鱼座','白羊座','金牛座','双子座','巨蟹座','狮子座','处女座','天秤座','天蝎座','射手座','摩羯座'], desc: '请如实填写，有机会获取星座活动福利' },
		{ mark: 'investment_challenges', title: '目前投资遇到的难点是什么？', type: 'textarea', must: false, max: 500, desc: '请简要描述，帮助我们更好地举办针对性的活动' },
		{ mark: 'improvement_goals', title: '您希望通过加入到梧桐投资研习俱乐部中提升自己的哪方面？', type: 'textarea', must: false, max: 500, desc: '请简要描述您希望提升的方面' },
		{ mark: 'other_question', title: '您对于俱乐部的建议或者想对我们说的话', type: 'textarea', must: false, max: 500, desc: '请简要描述您的建议或者想说的话' },
	],
	USER_CHECK_FORM: {
		name: 'formName|must|string|min:1|max:30|name=昵称',
		mobile: 'formMobile|must|mobile|name=手机',
		pic: 'formPic|must|string|name=头像',
		forms: 'formForms|array'
	},


	NEWS_NAME: '公告通知',
	NEWS_CATE: [
		{ id: 1, title: '公告通知' },

	],
	NEWS_FIELDS: [
	],

	ACTIVITY_NAME: '活动',
	ACTIVITY_CATE: [
		{ id: 1, title: '活动' },
	],
	ACTIVITY_FIELDS: [
		{ mark: 'city', title: '城市', type: 'area', ext: { city: true }, must: true },
		{ mark: 'cover', title: '封面图片', type: 'image', min: 1, max: 1, must: true },
		{ mark: 'swiper', title: '轮播图图片', type: 'image', min: 1, max: 1, must: false },
		{ mark: 'desc', title: '活动介绍', type: 'content', must: true }, 

	],
	ACTIVITY_FIELDS2: [
		{ mark: 'plat', title: '活动平台', type: 'text', must: true },
		{ mark: 'cover', title: '封面图片', type: 'image', min: 1, max: 1, must: true },
		{ mark: 'swiper', title: '轮播图图片', type: 'image', min: 1, max: 1, must: false },
		{ mark: 'desc', title: '活动介绍', type: 'content', must: true }, 

	],
	ACTIVITY_JOIN_FIELDS: [
		{ mark: 'name', type: 'text', title: '姓名', must: true, max: 30 },
		{ mark: 'phone', type: 'mobile', title: '手机', must: true, edit: false, ext: { hidden: true } },
		{ mark: 'company', title: '公司', type: 'text', must: true, max: 50, desc: '请填写您所在的公司名称' },
		{ mark: 'position', title: '职位', type: 'text', must: true, max: 30, desc: '请填写您的职位/岗位' },
		{ mark: 'comefrom', title: '了解本次活动的渠道', type: 'select', must: true, selectOptions: ['同学校友推荐', '海报宣传', '其他'], desc: '请选择您的渠道' },
		{ mark: 'is_gsxy_student', title: '是否为管院学生', type: 'radio', must: true, selectOptions: ['是', '否'] },
		{ mark: 'student_class', title: '您所在班级', type: 'text', must: true, desc: '请输入您所在班级', ext: { condition: { field: 'is_gsxy_student', value: '是' } } },
		{ mark: 'mba_intention', title: '是否有意向报考复旦MBA', type: 'select', must: true, selectOptions: ['已报考', '暂无意向', '有意向，正在了解'], desc: '请选择您的报考意向', ext: { condition: { field: 'is_gsxy_student', value: '否' } } },
		{ mark: 'study_info', title: '您的最高学历', type: 'select', must: true, selectOptions: ['大专', '本科', '硕士', '博士', '海外学历', '其他'], desc: '请选择您的最高学历', ext: { condition: { field: 'is_gsxy_student', value: '否' } } },
		{ mark: 'interested_topics', title: '对本场活动感兴趣的话题/领域', type: 'textarea', must: false, max: 500, desc: '请简要描述您感兴趣的话题或领域（选填）' }
	],


	COMMENT_NAME: '评价',
	COMMENT_FIELDS: [
		{ mark: 'content', title: '评价内容', type: 'textarea', must: true },
		{ mark: 'img', title: '图片', type: 'image', min: 0, max: 8, must: false },

	],

}