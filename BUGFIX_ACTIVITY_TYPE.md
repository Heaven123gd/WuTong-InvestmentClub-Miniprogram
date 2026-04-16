# 修复用户发起活动 ACTIVITY_TYPE 字段问题

## 问题描述

用户通过前台"发起"页面（activity_client/add）创建活动后，活动的 `ACTIVITY_TYPE` 字段仍然显示为 0（系统创建），而不是 1（用户发起），导致该活动无法在"我发起的活动"列表中显示。

## 根本原因

在 Service 层中调用 `await this.isAdmin()` 时，没有传递 token 参数，导致权限判断失败，所有活动都被标记为管理员发起（ACTIVITY_TYPE=0）。

### 问题代码流程

```
Controller (client_activity_controller.js)
  ↓
  调用 service.insertActivity(this._userId, input)
  ↓
Service (admin_activity_service.js)
  ↓
  尝试调用 await this.isAdmin() （没有传递 token）
  ↓
  isAdmin() 方法需要 token 参数，但 Service 实例没有 _token 属性
  ↓
  权限判断失败，isAdmin 始终为 false（catch 异常）
  ↓
  但由于逻辑错误，最终 ACTIVITY_TYPE 被设置为 0
```

## 解决方案

**改变策略**：不在 Service 层进行权限判断，而是在 **Controller 层**进行权限判断，然后将结果作为参数传递给 Service。

### 修改的文件

#### 1. `cloudfunctions/mcloud/project/club/controller/admin/client_activity_controller.js`

**修改方法**：
- `insertActivity()` - 添加权限判断，传递 `isAdmin` 参数
- `editActivity()` - 添加权限判断，传递 `isAdmin` 参数
- `statusActivity()` - 添加权限判断，传递 `isAdmin` 参数
- `delActivity()` - 添加权限判断，传递 `isAdmin` 参数

**示例代码**：
```javascript
// 判断是否是管理员
let isAdmin = false;
try {
    await this.isAdmin();
    isAdmin = true;
} catch (e) {
    // 不是管理员，是普通用户
    isAdmin = false;
}

console.log('insertActivity controller - userId:', this._userId, 'isAdmin:', isAdmin);

let service = new AdminActivityService();
let result = await service.insertActivity(this._userId, isAdmin, input);
```

#### 2. `cloudfunctions/mcloud/project/club/service/admin/admin_activity_service.js`

**修改方法**：
- `insertActivity(userId, isAdmin, {...})` - 接收 isAdmin 参数，移除 Service 层权限判断
- `editActivity(userId, isAdmin, {...})` - 接收 isAdmin 参数，移除 Service 层权限判断
- `statusActivity(id, status, userId, isAdmin)` - 接收 isAdmin 参数
- `delActivity(id, userId, isAdmin)` - 接收 isAdmin 参数

**关键改动**：
```javascript
// 原来的错误方式
async insertActivity(userId, {...}) {
    let isAdmin = false;
    try {
        await this.isAdmin();  // ❌ 错误：没有传递 token
        isAdmin = true;
    } catch (e) {
        isAdmin = false;
    }
    // ...
}

// 修复后的正确方式
async insertActivity(userId, isAdmin, {...}) {
    // ✅ 正确：isAdmin 由 Controller 传递
    console.log('insertActivity - userId:', userId, 'isAdmin:', isAdmin);
    
    let data = {
        ACTIVITY_TYPE: isAdmin ? 0 : 1,  // 0=后台发起,1=用户发起
        ACTIVITY_USER_ID: isAdmin ? '' : userId,
        // ...
    };
    // ...
}
```

## 调试日志

添加了以下调试日志，便于排查问题：

```javascript
console.log('insertActivity controller - userId:', this._userId, 'isAdmin:', isAdmin);
console.log('insertActivity - userId:', userId, 'isAdmin:', isAdmin);
console.log('insertActivity - ACTIVITY_TYPE:', data.ACTIVITY_TYPE, 'ACTIVITY_USER_ID:', data.ACTIVITY_USER_ID);
console.log('insertActivity - 活动已创建，ID:', id);
```

## 验证方法

### 1. 检查数据库

创建活动后，查看数据库中的活动记录：

```javascript
// 用户发起的活动应该显示：
{
    ACTIVITY_TYPE: 1,           // ✅ 用户发起
    ACTIVITY_USER_ID: "oXXXXX", // ✅ 用户的 openid
    ACTIVITY_TITLE: "...",
    // ...
}

// 管理员发起的活动应该显示：
{
    ACTIVITY_TYPE: 0,           // ✅ 管理员发起
    ACTIVITY_USER_ID: "",       // ✅ 空字符串
    ACTIVITY_TITLE: "...",
    // ...
}
```

### 2. 检查"我发起的活动"列表

`getMyActivityList()` 方法使用 `ACTIVITY_USER_ID: userId` 进行筛选，所以用户发起的活动应该能正确显示。

### 3. 查看控制台日志

在云函数日志中查看调试输出：
```
insertActivity controller - userId: oXXXXX, isAdmin: false
insertActivity - userId: oXXXXX, isAdmin: false
insertActivity - ACTIVITY_TYPE: 1, ACTIVITY_USER_ID: oXXXXX
insertActivity - 活动已创建，ID: 5f8a9c1b2d3e4f5g6h7i8j9k
```

## 测试步骤

1. **创建活动**
   - 登录普通用户账号
   - 进入"发起"页面
   - 填写活动信息并提交
   - 检查云函数日志中的 isAdmin 值（应为 false）

2. **验证数据库**
   - 查看新创建的活动记录
   - 确认 ACTIVITY_TYPE = 1
   - 确认 ACTIVITY_USER_ID = 用户的 openid

3. **验证列表显示**
   - 进入"我发起的活动"列表
   - 确认新创建的活动出现在列表中

4. **测试权限控制**
   - 尝试编辑/删除其他用户发起的活动
   - 应该提示"活动不存在或无权限操作"

## 相关代码位置

- Controller: `cloudfunctions/mcloud/project/club/controller/admin/client_activity_controller.js`
- Service: `cloudfunctions/mcloud/project/club/service/admin/admin_activity_service.js`
- Model: `cloudfunctions/mcloud/project/club/model/activity_model.js`
- 前端: `miniprogram/projects/club/pages/activity_client/add/activity_add.js`

## 后续改进

1. 移除调试日志（生产环境）
2. 考虑添加更详细的错误日志
3. 考虑添加审计日志记录用户操作

