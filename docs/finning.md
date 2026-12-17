# 水下踢蹼与姿态

从[单瓶](https://idiving.me/?view=dive&site=manta-point&camera=observer&rig=single)或[侧挂](https://idiving.me/?view=dive&site=manta-point&camera=observer&rig=sidemount)进入同一潜点，点「自动巡游」。从侧面观察脚蹼的高度和节奏，再拖动镜头到斜后方观察两片脚蹼的开合。停止巡游后，潜水员逐渐收腿悬停。

## 单瓶的水下自由踢

[《Research Diver's Manual》第 5.2 节](https://repository.library.noaa.gov/view/noaa/37659/noaa_37659_DS1.pdf#page=144)专门比较了戴蹼踢水和游泳打腿。脚蹼增大了有效推水面积，水下动作的节奏较慢，脚经过的弧线较宽。手册还提到保持膝关节放松，避免躯干过度滚转。[SSI 浮力课程](https://training.divessi.com/index.php?id=53073918)也强调了基础交替踢的髋部发力。

模型让左右大腿相差半个周期，小腿和脚蹼的方向依次滞后。膝盖保持微屈，蹼尖在换向时有弹性。稳定前进时，单腿每轮大约用 1.3 到 1.5 秒。这个节奏是动画参数，实际动作会因水流、脚蹼和潜水员而异。

## 侧挂、背飞双瓶和 CCR 的蛙踢

[TDI 的踢蹼讲解](https://www.tdisdi.com/tdi-diver-news/the-top-three-finning-techniques-and-when-to-use-each-one/?lang=nl)介绍了技术潜水员常用的蛙踢。双膝屈起，小腿向外打开，脚蹼沿弧线向后推水并合拢。[ERDI 的洞穴潜水文章](https://www.tdisdi.com/erdi-news/cave-and-cavern-diving-better-psd/?lang=ko)特别提到推水后的滑行阶段。

三套装备在巡游和快速前进时都使用对称蛙踢。模型在收腿时把蹼面放平，向外翻蹼后蹬夹，推进力随蹬夹升高，合蹼后靠惯性滑行。加速主要改变动作周期。倒退时会调整翻蹼和收腿的顺序。

## 悬停与观察

[DAN 的浮力与水平姿态说明](https://dan.org/alert-diver/article/mastering-neutral-buoyancy-and-trim/)讨论了水平配平、抬脚、对称蛙踢、屈膝交替踢和倒踢。游戏中悬停时躯干近水平、膝盖弯曲、脚蹼抬高，呼吸只带来轻微起伏。单独仰视或俯视时，身体保持稳定。

本站按装备设置默认前进动作，方便比较。真实潜水中，潜水员会根据环境和任务选择不同踢法。动画和模拟仪表仅用于体验。

## 复核

- [关节动画](../src/diver/motion.ts)控制髋、膝、踝及蹼面形变，[游动逻辑](../src/dive.ts)将推水阶段与前进速度关联。
- [动作测试](../qa/motion.test.mjs)在巡游和快速前进时检查左右相位、膝角、开合与滑行，并检查悬停、转向及倒踢。运行 `npm test` 即可复核。
- [镜头测试](../qa/core.test.mjs)覆盖 30、60、120 Hz 的横竖屏切换。[触屏测试](../qa/switch.mjs)检查连续切镜时的摇杆、巡游、时间和深度。
