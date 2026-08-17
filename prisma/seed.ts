import "dotenv/config"
import { PrismaClient } from "../src/generated/prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 开始填充种子数据...")

  // 1. 创建分类
  const categories = [
    { name: "电子产品", slug: "electronics" },
    { name: "服装鞋帽", slug: "clothing" },
    { name: "家居生活", slug: "home" },
    { name: "图书音像", slug: "books" },
    { name: "食品饮料", slug: "food" },
  ]

  // 清空旧数据
  await prisma.cartItem.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.user.deleteMany()

  const createdCategories: Record<string, string> = {}
  for (const cat of categories) {
    const created = await prisma.category.create({ data: cat })
    createdCategories[cat.slug] = created.id
    console.log(`  ✅ 分类: ${cat.name}`)
  }

  // 2. 创建商品
  const products = [
    { name: "MacBook Pro 16-inch", slug: "macbook-pro-16", description: "Apple M3 Pro 芯片，18GB 统一内存，512GB 固态硬盘，16.2英寸 Liquid Retina XDR 显示屏。适合专业创意工作和高性能计算需求。", price: 19999, image: "https://picsum.photos/seed/macbook/600/600", categorySlug: "electronics", stock: 50 },
    { name: "iPhone 16 Pro Max", slug: "iphone-16-pro-max", description: "6.9英寸超视网膜 XDR 显示屏，A18 Pro 芯片，4800万像素主摄，支持 5G 网络。钛金属设计，超瓷晶面板。", price: 9999, image: "https://picsum.photos/seed/iphone/600/600", categorySlug: "electronics", stock: 120 },
    { name: "Sony WH-1000XM5 降噪耳机", slug: "sony-wh1000xm5", description: "业界领先的降噪技术，30小时续航，支持 LDAC 高清音频。舒适轻量化设计，佩戴一整天也不会累。", price: 2999, image: "https://picsum.photos/seed/headphone/600/600", categorySlug: "electronics", stock: 200 },
    { name: "机械键盘 K8 Pro", slug: "mechanical-keyboard-k8-pro", description: "87键紧凑布局，Cherry MX 青轴，RGB 背光，蓝牙双模连接。PBT 键帽耐磨不打油。", price: 599, image: "https://picsum.photos/seed/keyboard/600/600", categorySlug: "electronics", stock: 300 },
    { name: "男士简约休闲夹克", slug: "men-casual-jacket", description: "经典立领设计，优质棉质面料，透气舒适。适合春秋季穿着，百搭款式。", price: 399, image: "https://picsum.photos/seed/jacket/600/600", categorySlug: "clothing", stock: 80 },
    { name: "女士羊毛大衣", slug: "women-wool-coat", description: "100%澳洲美利奴羊毛，双面呢工艺，剪裁优雅。经典驼色，百搭秋冬造型。", price: 1299, image: "https://picsum.photos/seed/coat/600/600", categorySlug: "clothing", stock: 40 },
    { name: "北欧简约台灯", slug: "nordic-desk-lamp", description: "极简设计，三档亮度调节，LED 护眼光源。实木底座 + 金属灯罩，质感出众。", price: 259, image: "https://picsum.photos/seed/lamp/600/600", categorySlug: "home", stock: 150 },
    { name: "日式陶瓷餐具套装", slug: "japanese-ceramic-set", description: "一壶四碗四碟，手工釉下彩，微波炉洗碗机适用。温润手感，让每一餐都有仪式感。", price: 369, image: "https://picsum.photos/seed/dishes/600/600", categorySlug: "home", stock: 60 },
    { name: "《深入理解计算机系统》", slug: "csapp", description: "计算机科学经典教材，从程序员视角深入讲解计算机系统原理。第3版，适合进阶学习。", price: 139, image: "https://picsum.photos/seed/csbook/600/600", categorySlug: "books", stock: 500 },
    { name: "《设计模式：可复用面向对象软件的基础》", slug: "design-patterns", description: "GoF 经典之作，23种设计模式全面解析。软件工程师必读，提升代码设计能力。", price: 79, image: "https://picsum.photos/seed/pattern/600/600", categorySlug: "books", stock: 300 },
    { name: "云南普洱熟茶饼", slug: "pu-erh-tea", description: "2018年古树普洱熟茶，357g 标准饼。汤色红浓明亮，陈香浓郁，回甘持久。", price: 268, image: "https://picsum.photos/seed/tea/600/600", categorySlug: "food", stock: 100 },
    { name: "瑞士莲特醇黑巧克力礼盒", slug: "lindt-chocolate", description: "70%可可黑巧克力，瑞士原装进口。丝滑口感，浓郁可可香，精美礼盒装。", price: 168, image: "https://picsum.photos/seed/chocolate/600/600", categorySlug: "food", stock: 200 },
  ]

  for (const p of products) {
    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        image: p.image,
        stock: p.stock,
        isPublished: true,
        categoryId: createdCategories[p.categorySlug],
      },
    })
    console.log(`  ✅ 商品: ${p.name}`)
  }

  // 3. 创建管理员用户（密码: admin123）
  const bcrypt = await import("bcryptjs")
  const hashedPassword = await bcrypt.hash("admin123", 10)
  await prisma.user.create({
    data: {
      name: "管理员",
      email: "admin@minimall.com",
      password: hashedPassword,
      role: "admin",
    },
  })

  // 4. 创建测试用户（密码: test123）
  const testHashed = await bcrypt.hash("test123", 10)
  await prisma.user.create({
    data: {
      name: "测试用户",
      email: "test@minimall.com",
      password: testHashed,
      role: "user",
    },
  })

  console.log("  ✅ 管理员: admin@minimall.com / admin123")
  console.log("  ✅ 测试用户: test@minimall.com / test123")
  console.log("🎉 种子数据填充完成！")

  // 统计
  const productCount = await prisma.product.count()
  const categoryCount = await prisma.category.count()
  console.log(`📊 共 ${categoryCount} 个分类，${productCount} 件商品`)
}

main()
  .catch((e) => {
    console.error("❌ 种子数据填充失败:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })