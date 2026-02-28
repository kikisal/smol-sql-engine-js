
const names		= [ "Liam Carter", "Olivia Bennett", "Noah Mitchell", "Emma Rodriguez", "Elijah Thompson", "Ava Collins", "James Parker", "Sophia Edwards", "Benjamin Turner", "Isabella Flores", "Lucas Morris", "Mia Rivera", "Henry Cook", "Charlotte Morgan", "Alexander Reed", "Amelia Rogers", "Michael Peterson", "Harper Gray", "Daniel Bailey", "Evelyn Cooper", "Matthew Richardson", "Abigail Cox", "Joseph Ward", "Emily Howard", "Samuel Torres", "Elizabeth Peterson", "David Ramirez", "Sofia Powell", "Carter Long", "Avery Patterson", "Owen Hughes", "Ella Simmons", "Wyatt Foster", "Scarlett Bryant", "John Alexander", "Grace Russell", "Jack Griffin", "Chloe Diaz", "Luke Hayes", "Victoria Myers", "Jayden Sanders", "Riley Ross", "Dylan Henderson", "Lily Coleman", "Gabriel Jenkins", "Aria Perry", "Anthony Butler", "Zoey Barnes", "Isaac Fisher", "Nora Henderson"];
const emails 	= ["liam.carter92@example.com","olivia.bennett17@mail.com","noah.mitchell84@example.org","emma.rodriguez55@mail.net","elijah.thompson33@example.com","ava.collins71@mail.org","james.parker09@example.net","sophia.edwards44@mail.com","benjamin.turner28@example.org","isabella.flores63@mail.net","lucas.morris11@example.com","mia.rivera76@mail.org","henry.cook38@example.net","charlotte.morgan95@mail.com","alexander.reed22@example.org","amelia.rogers67@mail.net","michael.peterson48@example.com","harper.gray19@mail.org","daniel.bailey73@example.net","evelyn.cooper36@mail.com","matthew.richardson58@example.org","abigail.cox14@mail.net","joseph.ward81@example.com","emily.howard26@mail.org","samuel.torres60@example.net","elizabeth.peterson42@mail.com","david.ramirez90@example.org","sofia.powell13@mail.net","carter.long77@example.com","avery.patterson31@mail.org","owen.hughes52@example.net","ella.simmons24@mail.com","wyatt.foster88@example.org","scarlett.bryant07@mail.net","john.alexander69@example.com","grace.russell15@mail.org","jack.griffin83@example.net","chloe.diaz40@mail.com","luke.hayes97@example.org","victoria.myers21@mail.net","jayden.sanders64@example.com","riley.ross12@mail.org","dylan.henderson75@example.net","lily.coleman29@mail.com","gabriel.jenkins86@example.org","aria.perry34@mail.net","anthony.butler59@example.com","zoey.barnes18@mail.org","isaac.fisher72@example.net","nora.henderson46@mail.com"];
const passwords = ["T9v$kL2pQ8","mX4#zR7!aN","P2@qW8eR5","bL9*Yt3$uK","Z7!nM4#xC2","rT5$hJ8@pL","Q1#wE6^rT9","vB3&nM7!kP","L8@cD2#fG5","xY4!zA9$kL","H6#jK3@pQ1","uI9$wE2!rT","C5^vB8#nM3","pL2!kJ7@hG","R4$eD9#fT6","nM8@bV3!cX","aS7#dF2$gH","tY1!uI6@oP","W3$rT8#yU5","kL9@pO4!iN","G2#hJ7$kL8","zX5!cV1@bN","D8$eR3#fT2","mN6@bV9!cX","qW4#eR7$tY","P9!oI2@uY6","sD3$fG8#hJ","vC1@xZ5!bN","T7$yU4#iO9","lK2!jH6@gF","R8#tY3$uI1","bN5@vC9!xZ","E4$rT7#yU2","hJ6!kL1@pO","M9#nB3$vC8","cX2@zA6!sD","Y5$tR8#eW4","uI7!oP2@qW","F3#gH9$jK6","xZ1@cV4!bN","K8$lJ2#hG5","nB6!vC3@xZ","Q4#wE7$rT1","pO9!iU5@yT","dF2@gH8!jK","tR7#yU3$eW","zA5!sD1@fG","V8$cX4#zA2","oP6!iU9@yT"];

function arrayRandIndex(arr) {
	return Math.round(Math.random() * (arr.length - 1));
}

function randomName() {
	return names[arrayRandIndex(names)];
}

function randomEmail() {
	return emails[arrayRandIndex(emails)];
}

function randomPassword() {
	return passwords[arrayRandIndex(passwords)];
}

module.exports = {
	randomName,
	randomEmail,
	randomPassword
};