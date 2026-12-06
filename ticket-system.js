'use strict';
const {
  PermissionsBitField, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder, UserSelectMenuBuilder, EmbedBuilder
} = require('discord.js');

const OPEN_CAT = '1577606478280392765';
const CLOSED_CAT = '1577606521695764500';
const PANEL_CHANNEL = '1575407370639773746';
const RATING_CHANNEL = '1577763869110182099';
const STAFF = ['1565046170269777970','1565048823989149928','1566035541043191908'];
const ADMIN_ROLES = ['1565048823989149928','1566035541043191908'];
const PRISON_PANEL = '1575356375809265754';
const PRISON_CAT = '1575356333769891890';
const PRISON_ROLE = '1566566633479082005';
// Role allowed to create staff-only automatic replies with !addrd.
const ADDRD_ROLE = '1565048823989149928';
const PURPLE = 0x7B2FF3;
const OPTIONS = [
  ['complaint_member','شكوى على عضو'],['complaint_staff','شكوى على اداري|ه'],
  ['shop','شراء من المتجر [Bots or roub]'],['group','طلب فتح قروب'],
  ['staff_apply','تقديم على الادارة'],['dev_apply','تقديم على الـDeveloper’s'],
  ['partner','شراكة او تعاون [Bc or rooms]'],['rooms','روم احسان ~ روم ميلاد ~ روم تعزيه']
];
const ROLE_TRANSFERS = {
  'رولات':'1566035541043191908','باندات':'1566137318945853540',
  'تفاعلي':'1566037511178948608','ميوتات':'1566037454933205143','السحب':'1566037454933205143'
};
const EMBED = (title, description='') => new EmbedBuilder().setColor(PURPLE).setTitle(title).setDescription(description).setTimestamp();
const isAdmin = m => !!m && (m.id===m.guild?.ownerId || ADMIN_ROLES.some(id=>m.roles?.cache?.has(id)) || m.permissions?.has?.(PermissionsBitField.Flags.Administrator));
const hasStaff = m => !!m && STAFF.some(id=>m.roles?.cache?.has(id));
const canAdminTicket = m => isAdmin(m) || hasStaff(m);
const clean = s => String(s||'').replace(/@everyone|@here/g,'@').slice(0,1800);

module.exports = function attachTicketSystem(client, cfg, db, saveDB) {
  db.tickets ||= {};
  db.ticketSettings ||= {};
  db.autoReplies ||= {};
  db.staffReplies ||= {};
  const ticketByChannel = id => db.tickets[id];
  // Application emojis belong to the bot application, not the guild.
  const appEmoji = name => client.application?.emojis?.cache?.find(e => e.name === name) || undefined;
  const button = (id,label,emojiName,style=ButtonStyle.Secondary,disabled=false) => {
    const b = new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style).setDisabled(disabled);
    const e=appEmoji(emojiName); if(e)b.setEmoji({ id: e.id, name: e.name, animated: e.animated });
    return b;
  };
  const standardRows = (channelId, ownerId) => [
    new ActionRowBuilder().addComponents(
      button(`yt:claim:${channelId}`,'Claim','Claim'),
      button(`yt:change:${channelId}`,'Change','Change'),
      button(`yt:close:${channelId}`,'Close','Close'),
      button(`yt:reopen:${channelId}`,'ReopenTicket','ReopenTicket')
    ),
    new ActionRowBuilder().addComponents(
      button(`yt:rating:${channelId}`,'Rating','Rating'),
      button(`yt:remove:${channelId}`,'Remove','Remove'),
      button(`yt:add:${channelId}`,'Add','allow'),
      button(`yt:rename:${channelId}`,'Rename','Rename')
    )
  ];
  const deny = async i => i.reply({embeds:[EMBED('ليس لديك صلاحيات','عذراً، لا تملك الصلاحية لاستخدام هذا الأمر أو الزر.')],ephemeral:true}).catch(()=>{});
  const ticketChannel = async (guild,id) => guild.channels.fetch(id).catch(()=>null);
  async function panel(guild) {
    const ch=await ticketChannel(guild,PANEL_CHANNEL); if(!ch?.isTextBased())return;
    const oldId=db.ticketSettings.panelMessageId;
    if(oldId){const old=await ch.messages.fetch(oldId).catch(()=>null);if(old)return;}
    else {const recent=await ch.messages.fetch({limit:20}).catch(()=>null);const found=recent?.find(m=>m.author.id===client.user.id&&m.components?.some(row=>row.components?.some(c=>c.customId==='yt:create')));if(found){db.ticketSettings.panelMessageId=found.id;saveDB();return;}}
    const panelEmoji = appEmoji('emoji_4');
    const menu=new StringSelectMenuBuilder().setCustomId('yt:create').setPlaceholder('اختر نوع التذكرة').addOptions(OPTIONS.map(([value,label])=>({label,value,...(panelEmoji ? {emoji: panelEmoji} : {})})));
    const e=EMBED('Yovn Support','اختر القسم المناسب من القائمة لفتح تذكرة مع فريق الدعم.');
    const payload={embeds:[e],components:[new ActionRowBuilder().addComponents(menu)]};
    const banner=cfg.ticketPanelImage || 'ticket-panel.png';
    const fs=require('fs'); if(fs.existsSync(banner)){const {AttachmentBuilder}=require('discord.js');payload.files=[new AttachmentBuilder(banner,{name:'ticket-panel.png'})];e.setImage('attachment://ticket-panel.png');}
    const sent=await ch.send(payload);db.ticketSettings.panelMessageId=sent.id;saveDB();
  }
  async function prisonPanel(guild){
    const ch=await ticketChannel(guild,PRISON_PANEL);if(!ch?.isTextBased())return;
    const oldId=db.ticketSettings.prisonPanelMessageId;
    if(oldId&&await ch.messages.fetch(oldId).catch(()=>null))return;
    if(!oldId){const recent=await ch.messages.fetch({limit:20}).catch(()=>null);const found=recent?.find(m=>m.author.id===client.user.id&&m.components?.some(row=>row.components?.some(c=>c.customId==='yt:prison-create')));if(found){db.ticketSettings.prisonPanelMessageId=found.id;saveDB();return;}}
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('yt:prison-create').setLabel('اضغط هنا لفتح تذكرة سجن').setStyle(ButtonStyle.Secondary));
    const sent=await ch.send({embeds:[EMBED('تذكرة السجن','اضغط الزر لفتح تذكرة خاصة.')],components:[row]});db.ticketSettings.prisonPanelMessageId=sent.id;saveDB();
  }
  async function createStandard(i,type){
    const existing=Object.values(db.tickets).find(t=>t.guildId===i.guildId&&t.ownerId===i.user.id&&t.kind==='standard'&&t.status==='open');
    if(existing){const ch=await ticketChannel(i.guild,existing.channelId);return i.reply({content:ch?`لديك تذكرة مفتوحة: ${ch}`:'لديك تذكرة مفتوحة بالفعل.',ephemeral:true});}
    const overwrites=[{id:i.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];
    overwrites.push({id:i.user.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory,PermissionsBitField.Flags.AttachFiles]});
    for(const id of STAFF)overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    const name=`ticket-${i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,16)||'member'}`;
    const ch=await i.guild.channels.create({name,type:ChannelType.GuildText,parent:OPEN_CAT,permissionOverwrites:overwrites,reason:`Yovn ticket: ${type}`});
    db.tickets[ch.id]={guildId:i.guildId,channelId:ch.id,ownerId:i.user.id,type,kind:'standard',status:'open',claimerId:null,createdAt:Date.now()};saveDB();
    await ch.send({content:`<@${i.user.id}> <@&${STAFF[0]}>`,allowedMentions:{users:[i.user.id],roles:[STAFF[0]]}});
    await ch.send({content:'لوحة تحكم',components:standardRows(ch.id,i.user.id)});
    await ch.send({content:`## حياك الله اشرح مشكلتك وانتضر الدعم يردون عليك 🤍 <@${i.user.id}>`,allowedMentions:{users:[i.user.id]}});
    return i.reply({content:`تم فتح تذكرتك: ${ch}`,ephemeral:true});
  }
  async function updateClaim(channel,ticket,claimer,roleId=null){
    const owner=await channel.guild.members.fetch(ticket.ownerId).catch(()=>null);
    const overwrites=[{id:channel.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];
    if(owner)overwrites.push({id:owner.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    for(const id of ADMIN_ROLES)if(!(claimer&&roleId===id))overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    if(ticket.previousClaimerId&&ticket.previousClaimerId!==ticket.ownerId&&ticket.previousClaimerId!==claimer?.id)overwrites.push({id:ticket.previousClaimerId,deny:[PermissionsBitField.Flags.ViewChannel]});
    if(claimer)overwrites.push({id:claimer.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    if(roleId&&!claimer)overwrites.push({id:roleId,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    await channel.permissionOverwrites.set(overwrites,'Yovn ticket claim/transfer');
  }
  async function closeTicket(channel,ticket){
    const overwrites=[{id:channel.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];
    for(const id of ADMIN_ROLES)overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    await channel.permissionOverwrites.set(overwrites,'Yovn ticket closed');
    await channel.setParent(CLOSED_CAT,{lockPermissions:false}).catch(()=>{});ticket.status='closed';ticket.closedAt=Date.now();saveDB();
    await channel.send({embeds:[EMBED('تم إغلاق التذكرة','تم إغلاق التذكرة وإخفاؤها عن الجميع باستثناء الإدارة المحددة.')]});
  }
  async function reopenTicket(channel,ticket){
    const overwrites=[{id:channel.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];
    overwrites.push({id:ticket.ownerId,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    for(const id of STAFF)overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    await channel.permissionOverwrites.set(overwrites,'Yovn ticket reopened');await channel.setParent(OPEN_CAT,{lockPermissions:false}).catch(()=>{});ticket.status='open';ticket.claimerId=null;saveDB();
    await channel.send({embeds:[EMBED('تمت إعادة فتح التذكرة','رجعت التذكرة إلى قائمة التذاكر المفتوحة.')]});
  }
  async function transferTicket(channel,ticket,roleId){
    const previous=ticket.claimerId;ticket.previousClaimerId=previous||null;ticket.claimerId=null;ticket.targetRoleId=roleId;ticket.status='open';
    const owner=await channel.guild.members.fetch(ticket.ownerId).catch(()=>null);
    const overwrites=[{id:channel.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];
    if(owner)overwrites.push({id:owner.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    for(const id of ADMIN_ROLES)overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    if(previous&&previous!==ticket.ownerId)overwrites.push({id:previous,deny:[PermissionsBitField.Flags.ViewChannel]});
    overwrites.push({id:roleId,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});
    await channel.permissionOverwrites.set(overwrites,'Yovn ticket role transfer');saveDB();
    const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`yt:roleclaim:${channel.id}:${roleId}`).setLabel('Claim').setStyle(ButtonStyle.Success));
    await channel.send({content:`<@&${roleId}>`,components:[row],allowedMentions:{roles:[roleId]}});
  }
  async function startRating(i,channel,ticket){
    const row=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`yt:score:${channel.id}`).setPlaceholder('اختر تقييمك من 1 إلى 10').addOptions(Array.from({length:10},(_,n)=>({label:String(n+1),value:String(n+1)}))));
    const note=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`yt:note:${channel.id}`).setLabel('ملاحظة').setStyle(ButtonStyle.Secondary));
    return i.reply({content:'قيّم تجربتك من 1 إلى 10، أو اضغط ملاحظة لإضافة تعليق.',components:[row,note],ephemeral:true});
  }
  async function deliverRating(i,channel,ticket,score,note=''){
    if(!i.deferred&&!i.replied)await i.deferReply({ephemeral:true});
    const e=EMBED('تقييم التذكرة',`**صاحب التذكرة:** <@${ticket.ownerId}>\n**التقييم:** ${score}/10\n**المستلم:** ${ticket.claimerId?`<@${ticket.claimerId}>`:'غير محدد'}\n**الملاحظة:** ${note||'بدون ملاحظة'}`);
    const rating=await ticketChannel(i.guild,RATING_CHANNEL);if(rating)await rating.send({embeds:[e]}).catch(()=>{});
    await channel.send({embeds:[e]}).catch(()=>{});
    if(ticket.claimerId){const user=await client.users.fetch(ticket.claimerId).catch(()=>null);if(user)await user.send({embeds:[e]}).catch(()=>{});}
    return i.editReply({content:'شكرًا على تقييمك 🤍'});
  }

  client.once('ready',async()=>{
    try { await client.application.emojis.fetch(); }
    catch (e) { console.error('Could not fetch bot application emojis:', e.message); }
    for(const guild of client.guilds.cache.values()){
      await panel(guild).catch(e=>console.error('Ticket panel:',e));
      await prisonPanel(guild).catch(e=>console.error('Prison ticket panel:',e));
    }
  });
  client.on('messageCreate',async msg=>{
    if(!msg.guild||msg.author.bot)return;
    const raw=msg.content.trim();const noPrefix=raw.startsWith('!')?raw.slice(1).trim():raw;const [head,...rest]=noPrefix.split(/\s+/);const cmd=(head||'').toLowerCase();

    // Public auto-replies: anyone may add a trigger using !رد trigger | response.
    // Staff auto-replies: only members with ADDRD_ROLE may add using !addrd trigger | response.
    if(cmd==='رد'||cmd==='addrd'){
      if(cmd==='addrd'&&!msg.member?.roles?.cache?.has(ADDRD_ROLE))return;
      const body=noPrefix.slice(head.length).trim();
      const split=body.indexOf('|');
      if(split<1||split===body.length-1)return msg.reply(cmd==='رد'?'الاستخدام: `!رد الكلمة | الرد`':'الاستخدام: `!addrd الكلمة | الرد`');
      const trigger=body.slice(0,split).trim().toLowerCase();
      const response=body.slice(split+1).trim();
      if(!trigger||!response)return;
      const store=cmd==='رد'?db.autoReplies:db.staffReplies;
      store[trigger]=response.slice(0,1800);saveDB();
      return msg.reply({content:`تم حفظ الرد على **${trigger}** بنجاح.`}).catch(()=>{});
    }

    // Both public and staff-created triggers answer everyone; staff replies take priority.
    const lookup=raw.toLowerCase();
    const automaticReply=db.staffReplies[lookup]??db.autoReplies[lookup];
    if(automaticReply)return msg.reply({content:automaticReply,allowedMentions:{parse:[]}}).catch(()=>{});

    const aliases={اغلاق:'close',close:'close',اضافة:'add',اضافه:'add',add:'add',ازالة:'remove',ازاله:'remove',remove:'remove',استدعاء:'call',warning:'call',تقييم:'rating',rater:'rating'};
    const action=aliases[cmd]||cmd;
    if(ROLE_TRANSFERS[cmd]){
      if(!canAdminTicket(msg.member))return denyMessage(msg);
      const t=ticketByChannel(msg.channel.id);if(!t||t.kind!=='standard'||t.status!=='open')return;
      await transferTicket(msg.channel,t,ROLE_TRANSFERS[cmd]);return msg.react('✅').catch(()=>{});
    }
    if(['close','add','remove','call','rating'].includes(action)){
      const t=ticketByChannel(msg.channel.id);if(!t||t.kind!=='standard')return;
      if(action==='call'){
        const owner=await client.users.fetch(t.ownerId).catch(()=>null);if(!owner)return msg.reply('تعذر الوصول لصاحب التذكرة.');
        const link=`https://discord.com/channels/${msg.guild.id}/${msg.channel.id}`;
        try{await owner.send(`راجع تذكرتك 🤍\n${link}`);return msg.react('✅').catch(()=>{});}catch{return msg.reply('تعذر إرسال التنبيه، قد يكون الخاص مغلقًا.');}
      }
      if(!canAdminTicket(msg.member))return denyMessage(msg);
      if(action==='close'){await closeTicket(msg.channel,t);return msg.react('✅').catch(()=>{});}
      if(action==='rating'){const row=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`yt:score:${msg.channel.id}`).setPlaceholder('اختر تقييمك من 1 إلى 10').addOptions(Array.from({length:10},(_,n)=>({label:String(n+1),value:String(n+1)}))));const noteRow=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`yt:note:${msg.channel.id}`).setLabel('ملاحظة').setStyle(ButtonStyle.Secondary));await msg.reply({content:'قيّم تجربتك من 1 إلى 10 أو أضف ملاحظة.',components:[row,noteRow]});return msg.react('✅').catch(()=>{});}
      const target=msg.mentions.members.first()||await msg.guild.members.fetch(rest[0]?.replace(/[<@!>]/g,'')||'').catch(()=>null);if(!target)return msg.reply('حدد العضو بالمنشن أو الآيدي.');
      if(action==='add')await msg.channel.permissionOverwrites.edit(target.id,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true});
      else await msg.channel.permissionOverwrites.delete(target.id).catch(()=>{});
      return msg.react('✅').catch(()=>{});
    }
  });
  async function denyMessage(msg){return msg.reply({embeds:[EMBED('ليس لديك صلاحيات','عذراً، لا تملك الصلاحية لاستخدام هذا الأمر أو الزر.')]});}

  client.on('interactionCreate',async i=>{
    try{
      if(i.isStringSelectMenu()&&i.customId==='yt:create')return createStandard(i,i.values[0]);
      if(i.isButton()&&i.customId==='yt:prison-create'){
        const existing=Object.values(db.tickets).find(t=>t.kind==='prison'&&t.guildId===i.guildId&&t.ownerId===i.user.id&&t.status==='open');if(existing)return i.reply({content:`لديك تذكرة سجن: <#${existing.channelId}>`,ephemeral:true});
        const ch=await i.guild.channels.create({name:`prison-${i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,14)||'member'}`,type:ChannelType.GuildText,parent:PRISON_CAT,permissionOverwrites:[{id:i.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]},{id:i.user.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]},{id:PRISON_ROLE,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]}]});
        db.tickets[ch.id]={guildId:i.guildId,channelId:ch.id,ownerId:i.user.id,kind:'prison',status:'open',createdAt:Date.now()};saveDB();
        const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`yt:prison-reopen:${ch.id}`).setLabel('إعادة فتح التكت').setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId(`yt:prison-close:${ch.id}`).setLabel('قفل التكت').setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId(`yt:prison-open:${ch.id}`).setLabel('فتح التكت').setStyle(ButtonStyle.Secondary));
        await ch.send({content:`<@${i.user.id}> <@&${PRISON_ROLE}>`,components:[row]});return i.reply({content:`تم فتح تذكرة السجن: ${ch}`,ephemeral:true});
      }
      if(!i.customId?.startsWith('yt:'))return;
      const p=i.customId.split(':');const action=p[1],channelId=p[2];const t=ticketByChannel(channelId);const ch=await ticketChannel(i.guild,channelId);if(!t||!ch)return i.reply({content:'التذكرة غير موجودة.',ephemeral:true});
      if(t.kind==='prison'){
        if(![t.ownerId,PRISON_ROLE].some(id=>id===i.user.id||i.member?.roles?.cache?.has(id)))return deny(i);
        if(action==='prison-close'){await ch.permissionOverwrites.edit(t.ownerId,{ViewChannel:false});t.status='closed';saveDB();return i.reply({content:'تم قفل التذكرة.',ephemeral:true});}
        if(action==='prison-open'||action==='prison-reopen'){await ch.permissionOverwrites.edit(t.ownerId,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true});t.status='open';saveDB();return i.reply({content:'تم فتح التذكرة.',ephemeral:true});}
        return;
      }
      if(action==='score'){
        if(i.user.id!==t.ownerId)return deny(i);const score=Number(i.values[0]);return deliverRating(i,ch,t,score,'');
      }
      if(action==='note'){
        if(i.user.id!==t.ownerId)return deny(i);
        const {ModalBuilder,TextInputBuilder,TextInputStyle,ActionRowBuilder}=require('discord.js');const modal=new ModalBuilder().setCustomId(`yt:note-modal:${channelId}`).setTitle('إضافة ملاحظة');modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('note').setLabel('اكتب ملاحظتك').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(800)));return i.showModal(modal);
      }
      if(action==='note-modal'&&i.isModalSubmit()){if(i.user.id!==t.ownerId)return deny(i);const note=i.fields.getTextInputValue('note');return deliverRating(i,ch,t,'—',note);}
      if(action==='roleclaim'){
        const roleId=p[3];if(!i.member.roles.cache.has(roleId))return deny(i);
        t.claimerId=i.user.id;t.targetRoleId=roleId;saveDB();await updateClaim(ch,t,i.member,roleId);
        await ch.send({embeds:[EMBED('تم استلام التذكرة',`<@${i.user.id}> لمساعدتك`)]});return i.update({content:'تم استلام التذكرة.',components:[]});
      }
      if(action==='rename-modal'&&i.isModalSubmit()){
        if(!canAdminTicket(i.member))return deny(i);
        const newName=i.fields.getTextInputValue('ticket-name').trim().replace(/[\\/@#:`]/g,'-').replace(/\s+/g,'-').slice(0,100);
        if(!newName)return i.reply({content:'اكتب اسمًا صالحًا للتذكرة.',ephemeral:true});
        await ch.setName(newName);return i.reply({content:`تم تغيير اسم التذكرة إلى **${newName}**.`,ephemeral:true});
      }
      if(['claim','change','close','reopen','add','remove','rating','rename'].includes(action)){
        if(action==='rating'){if(i.user.id!==t.ownerId)return deny(i);return startRating(i,ch,t);}
        if(!canAdminTicket(i.member))return deny(i);
        if(action==='rename'){
          const {ModalBuilder,TextInputBuilder,TextInputStyle,ActionRowBuilder}=require('discord.js');
          const modal=new ModalBuilder().setCustomId(`yt:rename-modal:${channelId}`).setTitle('Rename Ticket');
          modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ticket-name').setLabel('اسم التذكرة الجديد').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(100)));
          return i.showModal(modal);
        }
        if(action==='claim'){
          t.claimerId=i.user.id;delete t.targetRoleId;saveDB();await updateClaim(ch,t,i.member);return i.reply({embeds:[EMBED('تم استلام التذكرة',`<@${i.user.id}> لمساعدتك`)]});
        }
        if(action==='change'){t.claimerId=null;delete t.targetRoleId;delete t.previousClaimerId;saveDB();const owner=await i.guild.members.fetch(t.ownerId).catch(()=>null);const overwrites=[{id:i.guild.roles.everyone.id,deny:[PermissionsBitField.Flags.ViewChannel]}];if(owner)overwrites.push({id:owner.id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});for(const id of STAFF)overwrites.push({id,allow:[PermissionsBitField.Flags.ViewChannel,PermissionsBitField.Flags.SendMessages,PermissionsBitField.Flags.ReadMessageHistory]});await ch.permissionOverwrites.set(overwrites);return i.reply({embeds:[EMBED('تم إلغاء الاستلام','أصبحت التذكرة متاحة للاستلام من جديد.')]});}
        if(action==='close'){await closeTicket(ch,t);return i.reply({content:'تم إغلاق التذكرة.',ephemeral:true});}
        if(action==='reopen'){await reopenTicket(ch,t);return i.reply({content:'تمت إعادة فتح التذكرة.',ephemeral:true});}
        if(action==='add'||action==='remove'){
          const menu=new UserSelectMenuBuilder().setCustomId(`yt:${action}-user:${channelId}`).setPlaceholder(action==='add'?'اختر عضوًا لإضافته':'اختر عضوًا لإزالته').setMinValues(1).setMaxValues(1);
          return i.reply({components:[new ActionRowBuilder().addComponents(menu)],ephemeral:true});
        }
      }
      if(action==='add-user'||action==='remove-user'){
        if(!canAdminTicket(i.member))return deny(i);const userId=i.values[0];if(action==='add-user')await ch.permissionOverwrites.edit(userId,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true});else await ch.permissionOverwrites.delete(userId).catch(()=>{});return i.reply({content:'تم تنفيذ العملية.',ephemeral:true});
      }
    }catch(err){console.error('Ticket interaction error:',err);if(!i.replied&&!i.deferred)await i.reply({content:'حدث خطأ أثناء تنفيذ العملية.',ephemeral:true}).catch(()=>{});}
  });
};
