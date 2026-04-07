# Reboot 2026

每天 5 分钟，重启你的人生。

这是一个基于 Expo + React Native 的移动端自我校准应用，围绕 3 个日常动作构建：

- 早晨仪式：反向愿景、极简愿景、身份确认
- 白天中断：3 次提醒下的快速检查
- 晚间复盘：能量值、明天唯一要事、通关结算

当前版本还包含：

- 历史数据查看
- JSON 历史数据导出
- 每日本地通知提醒

## 技术栈

- Expo `~54.0.33`
- React Native `0.81.5`
- React `19.1.0`
- React Navigation `native-stack`
- Zustand + AsyncStorage
- expo-notifications
- expo-file-system
- expo-sharing

## 项目结构

```text
.
├── App.js
├── app.json
├── assets/
├── src/
│   ├── components/
│   │   └── DismissKeyboardView.js
│   ├── navigation/
│   │   └── AppNavigator.js
│   ├── screens/
│   │   ├── LoadingScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── MorningRitualScreen.js
│   │   ├── DaytimeCheckScreen.js
│   │   ├── EveningReviewScreen.js
│   │   └── WeeklyReviewScreen.js
│   ├── services/
│   │   └── notificationService.js
│   ├── stores/
│   │   └── useAppStore.js
│   ├── theme/
│   │   └── index.js
│   └── utils/
│       └── dailyProgress.js
└── package.json
```

## 架构说明

### 1. 入口层

- `App.js`
  - 启动加载页 `LoadingScreen`
  - 初始化本地通知权限和提醒调度
  - 启动完成后进入主导航

### 2. 导航层

- `src/navigation/AppNavigator.js`
  - 使用 `createNativeStackNavigator`
  - 当前页面包括：
    - `Dashboard`
    - `MorningRitual`
    - `DaytimeCheck`
    - `EveningReview`
    - `HistoryData`

### 3. 页面层

- `DashboardScreen`
  - 首页入口
  - 展示今日进度、主流程入口、历史数据查看入口

- `MorningRitualScreen`
  - 3 步晨间输入流程
  - 保存当天晨间数据

- `DaytimeCheckScreen`
  - 3 个白天中断检查
  - 每个检查只保留最相关的输入项

- `EveningReviewScreen`
  - 晚间复盘
  - 保存能量值和明天唯一要事

- `WeeklyReviewScreen`
  - 历史数据查看
  - 支持按起止日期查看
  - 支持导出 JSON 数据

### 4. 状态层

- `src/stores/useAppStore.js`
  - 使用 Zustand 管理全局状态
  - 使用 `persist + AsyncStorage` 持久化到本地
  - 以 `yyyy-MM-dd` 为 key 保存每天的数据

`dailyData` 的核心结构：

```js
{
  "2026-04-06": {
    morning: {
      completed: true,
      reverseVision: "",
      miniVision: "",
      identity: ""
    },
    daytime: {
      check1: true,
      check2: false,
      check3: false,
      reflections: {
        check1: { avoidanceType: "", proudLevel: "", note: "", completedAt: "" },
        check2: { avoidanceType: "", proudLevel: "", note: "", completedAt: "" },
        check3: { avoidanceType: "", proudLevel: "", note: "", completedAt: "" }
      }
    },
    evening: {
      completed: false,
      energy: 5,
      tomorrowGoal: ""
    },
    isPassed: false
  }
}
```

### 5. 业务规则层

- `src/utils/dailyProgress.js`
  - 通关规则
  - 今日进度计算
  - 连续天数计算
  - 按日期范围筛选历史数据
  - 能量趋势数据构建

当前通关规则：

- 早晨仪式完成
- 白天中断至少完成 2 次

### 6. 服务层

- `src/services/notificationService.js`
  - 请求通知权限
  - 配置前台通知展示
  - 调度每日提醒

默认提醒时间：

- `06:00` 早晨仪式
- `11:00` 白天检查 1
- `14:00` 白天检查 2
- `21:00` 晚间复盘

## 本地运行

### 环境要求

- Node.js
- npm
- Expo CLI 通过 `npx expo` 使用

建议：

- iOS 开发使用 macOS + Xcode
- Android 开发使用 Android Studio

安装依赖：

```bash
npm install
```

### 通用启动

```bash
npm start
```

这会启动 Expo 开发服务，你可以：

- 用 Expo Go 扫码运行
- 在模拟器中打开
- 在浏览器中查看 Web 版本

如果你本地遇到 Expo 缓存问题，可以使用：

```bash
npx expo start -c
```

## iOS 运行方式

### 方式 1：直接启动 iOS 模拟器

```bash
npm run ios
```

等价于：

```bash
npx expo start --ios
```

适用条件：

- 当前机器是 macOS
- 已安装 Xcode
- 已安装 iOS Simulator

### 方式 2：先启动服务，再在 iOS 端连接

```bash
npm start
```

然后：

- 在 iOS 模拟器中打开 Expo Go
- 或在真机中打开 Expo Go 并扫码

注意：

- 真机通知权限测试更接近真实环境
- 某些原生模块变更后，建议重启 Expo 服务再测试

## Android 运行方式

### 方式 1：直接启动 Android 模拟器

```bash
npm run android
```

等价于：

```bash
npx expo start --android
```

适用条件：

- 已安装 Android Studio
- 已创建并启动 Android Emulator

### 方式 2：先启动服务，再在 Android 真机连接

```bash
npm start
```

然后：

- 使用 Expo Go 扫码
- 或通过局域网连接到 Metro 服务

## Web 运行方式

```bash
npm run web
```

## iOS / Android 打包方式

这个项目是 Expo 管理的 React Native 应用。要打包成可安装或可发布的 iOS / Android 应用，当前推荐方式是使用 `EAS Build`。

### 打包前准备

1. 安装 EAS CLI

```bash
npm install -g eas-cli
```

2. 登录 Expo 账号

```bash
eas login
```

3. 在项目根目录初始化 EAS 配置

```bash
eas build:configure
```

这一步会生成 `eas.json`。

### Android 打包

#### 生成生产包

```bash
eas build --platform android
```

通常可用于生成：

- `aab`：用于 Google Play 上架
- `apk`：用于内部测试或直接安装

如果你想明确做内部测试包，通常会在 `eas.json` 里加一个 `preview` 或 `development` profile，然后执行：

```bash
eas build --platform android --profile preview
```

#### 本地构建 Android

如果你希望在本机而不是 EAS 云端构建，可以使用：

```bash
eas build --platform android --local
```

前提：

- 本机已安装并配置 Android Studio
- Android SDK / Java 环境已经可用

### iOS 打包

#### 生成 iPhone 真机安装包 / App Store 构建

```bash
eas build --platform ios
```

前提：

- 已登录 Expo 账号
- 有 Apple Developer 账号
- 已完成证书和签名配置

#### 生成 iOS Simulator 包

如果只是给模拟器安装测试，需要在 `eas.json` 里配置一个带 `simulator: true` 的 profile，例如：

```json
{
  "build": {
    "preview": {
      "ios": {
        "simulator": true
      }
    }
  }
}
```

然后执行：

```bash
eas build --platform ios --profile preview
```

这个构建只能安装到 iOS Simulator，不能安装到真机。

#### 本地构建 iOS

```bash
eas build --platform ios --local
```

前提：

- 当前机器是 macOS
- 已安装 Xcode
- 本地签名环境可用

### 打包后的提交流程

如果你要继续提交到应用商店，通常是：

- Android：上传 `.aab` 到 Google Play Console
- iOS：通过 `eas submit --platform ios` 提交到 App Store Connect

也可以继续使用：

```bash
eas submit --platform android
eas submit --platform ios
```

### 推荐做法

如果只是开发和功能测试：

- 本地运行：`npm run ios` / `npm run android`
- 或用 Expo Go 连接开发服务

如果是要生成真正的安装包或上架包：

- 使用 `eas build --platform android`
- 使用 `eas build --platform ios`

如果是给测试同学分发：

- 在 `eas.json` 里配置 `preview` / `internal` profile
- 使用 EAS Build 生成测试包

## 数据与存储

- 所有业务数据默认存本地
- 持久化介质是 `AsyncStorage`
- 历史数据查看直接读取本地持久化数据
- 导出的 JSON 文件会先写入缓存目录，再通过系统分享面板导出

## 通知说明

项目启动时会尝试：

1. 请求通知权限
2. 注册通知 handler
3. 调度每日提醒

如果系统拒绝通知权限：

- 提醒不会被成功调度
- 需要到系统设置中手动重新开启

## 常见开发命令

```bash
npm install
npm start
npm run ios
npm run android
npm run web
npx expo start -c
```

## 当前功能范围

当前 README 对应的是目前仓库中的实现，不是最初的完整产品规划。已经落地的核心能力包括：

- 加载页
- 首页主流程入口
- 早晨仪式
- 白天中断
- 晚间复盘
- 历史数据查看
- JSON 导出
- 本地通知

## 后续可以继续补的方向

- CSV 文件导出
- 历史数据导出成功提示
- 历史数据筛选快捷范围
- 更完善的通知设置页
- TypeScript 化



-------
参考地址：https://x.com/thedankoe/status/2010751592346030461

------
android:https://expo.dev/accounts/tuanhe/projects/reboot2026/builds/5e622bed-f055-4f91-8989-c0aec2c388fe

------
todo: 更新app后保存历史数据
