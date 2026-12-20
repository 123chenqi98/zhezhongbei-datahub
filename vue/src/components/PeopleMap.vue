<script setup>
// 找人地图（阶段⑤声明式版）：状态/派生/行为全部来自 usePeopleMap composable；
// 模板结构与原生 renderPanel/stageHtml/hubHtml/moreHtml 逐块对应，class 名保持一致以复用 portal.css
import { computed } from 'vue';
import { usePeopleMap } from '../composables/usePeopleMap.js';
import PersonChip from './people/PersonChip.vue';
import PersonDetail from './people/PersonDetail.vue';
import PmAvatar from './people/PmAvatar.vue';
import SvgIcon from './SvgIcon.vue';

const {
  LAYERS, COLORS, LINKS, cities, registry, teamById, ORG, ORG_SRC, hubView,
  layer, kw, view, mode, moreOpen, toastMsg, toastShow, copiedName,
  dots, litLinks, tip, tipShow, activePerson, leadPressed, introQuick, layerIntro,
  cityPanel, searchBlocks, mapEmpty, hubEmpty, leadPid,
  onKwInput, externalSearch, enterCity, leaveCity, setLayer, clickCity, openPerson, back, onMask,
  setMode, onMoreToggle, copyName, panelClass, maskClass,
  mapviewRef, hubviewRef, scrollRef, kwRef
} = usePeopleMap();

const cityPos = Object.fromEntries(cities.map(c => [c.name, c]));
const linkPaths = LINKS.map(([a, b]) => ({ key: `${a}-${b}`, d: `M${cityPos[a].x},${cityPos[a].y} L${cityPos[b].x},${cityPos[b].y}` }));
const switches = [['map', 'locate', '地图找人'], ['hub', 'process', '横向专项']];

// 对外暴露深链搜索入口，供 HomeView 消费顶栏 ?ppl= 人员定位
defineExpose({ externalSearch });
</script>

<template>
  <div class="pmap" id="pmap">
    <div class="pm-toolbar">
      <label class="pm-search">
        <SvgIcon name="search" />
        <input id="pm-kw" ref="kwRef" type="search" autocomplete="off" placeholder="搜索姓名 / 城市 / 片区 / 专项"
          aria-label="搜索找人地图" @input="onKwInput">
      </label>
      <div id="pm-layerswrap" :hidden="mode !== 'map'">
        <div class="pm-layers" role="group" aria-label="体系图层">
          <button v-for="l in LAYERS" :key="l.id" type="button" class="pm-layer"
            :data-layer="l.id" :aria-pressed="layer === l.id" :style="{ '--lc': COLORS[l.id] }" @click="setLayer(l.id)">
            <span class="pm-ld"></span>{{ l.name }}
          </button>
        </div>
      </div>
      <div class="pm-switch" role="group" aria-label="找人方式切换">
        <button v-for="[mv, icon, label] in switches" :key="mv" type="button" class="pm-sw"
          :data-mode="mv" :aria-pressed="mode === mv" @click="setMode(mv)">
          <SvgIcon :name="icon" />{{ label }}
        </button>
      </div>
    </div>

    <div id="pm-mapview" ref="mapviewRef" :hidden="mode !== 'map'">
      <div class="pm-mapwrap">
        <div class="pm-stage" id="pm-stage">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="map-land" d="M12,18 Q30,6 48,14 T86,20 Q92,34 80,44 Q86,58 70,66 Q60,86 40,84 Q20,82 16,62 Q4,48 12,30 Z" />
            <g>
              <path v-for="lk in linkPaths" :key="lk.key" class="map-link"
                :class="{ lit: litLinks.has(lk.key) }" :data-link="lk.key" :d="lk.d" />
            </g>
          </svg>
          <button v-for="d in dots" :key="d.i" type="button" class="map-city"
            :class="{ 'is-zero': d.zero, 'is-hit': d.hit, 'is-dim': d.dim }" :data-city="d.i"
            :aria-pressed="d.pressed"
            :style="{ '--x': `${d.x}%`, '--y': `${d.y}%`, '--i': d.i, '--lc': d.color }"
            @mouseenter="enterCity(d.i)" @focus="enterCity(d.i)"
            @mouseleave="leaveCity" @blur="leaveCity" @click="clickCity(d.i)">
            <span class="map-dot">{{ d.name[0] }}<span class="map-badge">{{ d.n }}</span></span>
            <span class="map-name">{{ d.name }}</span>
          </button>
          <div class="map-tip" id="map-tip" :class="{ show: tipShow }">
            <template v-if="tip">
              <b>{{ tip.name }}</b>
              <span v-for="r in tip.rows" :key="r.name" class="mt-row"><i>{{ r.name }}</i><span>{{ r.n }} 人</span></span>
            </template>
          </div>
        </div>

        <aside class="pm-panel" id="pm-panel" :class="panelClass" aria-live="polite">
          <div class="pm-pin" id="pm-pin" hidden></div>
          <div class="pm-scroll" ref="scrollRef">
            <!-- 人员详情 -->
            <div v-if="view === 'person'" class="pm-swap">
              <button type="button" class="pm-back" data-back style="margin-bottom:12px" aria-label="返回" @click="back">
                <SvgIcon name="arrow" />
              </button>
              <PersonDetail :p="activePerson" :team-name="teamById[activePerson.team].name"
                :copied="copiedName === activePerson.name" @copy="copyName" />
            </div>

            <!-- 搜索结果（多城市） -->
            <div v-else-if="view === 'search'" class="pm-swap">
              <div class="pm-panel-head">
                <button type="button" class="pm-back" data-back aria-label="返回" @click="back"><SvgIcon name="arrow" /></button>
                <div>
                  <h3>搜索：{{ kw }}</h3>
                  <p>{{ searchBlocks.people }} 位对接人 · 分布在 {{ searchBlocks.cityN }} 个城市</p>
                </div>
              </div>
              <template v-if="searchBlocks.blocks.length">
                <div v-for="b in searchBlocks.blocks" :key="b.name" class="pm-pgroup">
                  <h4><span class="pm-gd" style="background:#28654d"></span>{{ b.name }}</h4>
                  <div class="pm-chips">
                    <PersonChip v-for="pid in b.people" :key="pid" :pid="pid" extra="is-found"
                      :pressed="leadPressed(pid)" @click="openPerson(pid)" />
                  </div>
                </div>
              </template>
              <p v-else class="pm-dempty">没有在城市对接人中找到匹配项。</p>
            </div>

            <!-- 城市面板 -->
            <div v-else-if="view === 'city'" class="pm-swap">
              <div class="pm-panel-head">
                <button type="button" class="pm-back" data-back aria-label="返回" @click="back"><SvgIcon name="arrow" /></button>
                <div>
                  <h3>{{ cityPanel.name }}</h3>
                  <p>{{ cityPanel.zones }} 个片区 · {{ cityPanel.subtitle }}</p>
                </div>
              </div>
              <template v-if="cityPanel.groups.length">
                <div v-for="(g, gi) in cityPanel.groups" :key="gi" class="pm-pgroup">
                  <h4><span class="pm-gd" :style="{ background: g.color }"></span>{{ g.label }}</h4>
                  <div class="pm-chips">
                    <PersonChip v-for="x in g.people" :key="x.pid" :pid="x.pid" :extra="x.cls"
                      :pressed="leadPressed(x.pid)" @click="openPerson(x.pid)" />
                  </div>
                </div>
              </template>
              <p v-else class="pm-dempty">{{ cityPanel.empty }}</p>
            </div>

            <!-- 介绍态：全部体系 -->
            <div v-else-if="layer === 'all'" class="pm-swap">
              <button type="button" class="pm-banner" :data-pid="leadPid.biz"
                :aria-pressed="leadPressed(leadPid.biz)" @click="openPerson(leadPid.biz)">
                <PmAvatar :name="registry[leadPid.biz].name" :size="42" />
                <span>
                  <b>{{ registry[leadPid.biz].name }} · {{ registry[leadPid.biz].role }}</b>
                  <span>{{ registry[leadPid.biz].scope }}</span>
                </span>
              </button>
              <div class="pm-tipbox" style="margin-top:13px">
                <b>怎么用这张地图</b><br>① 点击发光的城市节点，查看当地全部对接人；<br>② 顶部切换「体系图层」，节点人数随之联动；<br>③ 直接搜姓名，城市会自动点亮定位。
              </div>
              <div class="pm-quick">
                <button v-for="r in introQuick" :key="r.i" type="button" :data-city="r.i" @click="clickCity(r.i)">
                  {{ r.name }}<span>{{ r.zones }} 片区 · {{ r.count }} 位对接人</span>
                </button>
              </div>
            </div>

            <!-- 介绍态：单体系全员名单 -->
            <div v-else class="pm-swap">
              <div class="pm-leads">
                <button v-if="layerIntro.leadP != null" type="button" class="pm-banner"
                  :data-pid="layerIntro.leadP" :aria-pressed="leadPressed(layerIntro.leadP)"
                  @click="openPerson(layerIntro.leadP)">
                  <PmAvatar :name="registry[layerIntro.leadP].name" :size="42" />
                  <span>
                    <b>{{ registry[layerIntro.leadP].name }} · {{ registry[layerIntro.leadP].role }}</b>
                    <span>{{ registry[layerIntro.leadP].scope }}</span>
                  </span>
                </button>
              </div>
              <div class="pm-tipbox" style="margin-top:13px">
                <b>{{ layerIntro.teamName }}体系 · 全员名单</b><br>
                负责人：{{ layerIntro.leadP != null ? registry[layerIntro.leadP].name : '—' }} ＋ 成员 {{ layerIntro.memberCount }} 人（一人多岗按姓名去重）<br>
                点击姓名查看分工与负责片区，也可在顶部直接搜索。
              </div>
              <div style="margin-top:13px">
                <!-- 业务线：按城市 → 片区分组 -->
                <template v-if="layerIntro.kind === 'biz'">
                  <div v-for="cg in layerIntro.cityGroups" :key="cg.name" class="pm-pgroup">
                    <h4><span class="pm-gd" :style="{ background: cg.color }"></span>{{ cg.name }}</h4>
                    <div v-for="row in cg.rows" :key="row.label" class="pm-layrow">
                      <span class="pm-layzone">{{ row.label }}</span>
                      <div class="pm-chips">
                        <PersonChip v-for="pid in row.people" :key="pid" :pid="pid"
                          :pressed="leadPressed(pid)" @click="openPerson(pid)" />
                      </div>
                    </div>
                  </div>
                </template>
                <!-- 运营/销支/市场：横向专项 + 各城市对接 -->
                <template v-else>
                  <div v-if="layerIntro.hRows.length" class="pm-pgroup">
                    <h4><span class="pm-gd" :style="{ background: layerIntro.color }"></span>横向专项统筹</h4>
                    <div v-for="r in layerIntro.hRows" :key="r.scope" class="pm-layrow">
                      <span class="pm-layzone">{{ r.scope }}</span>
                      <div class="pm-chips">
                        <PersonChip v-for="pid in r.people" :key="pid" :pid="pid"
                          :pressed="leadPressed(pid)" @click="openPerson(pid)" />
                      </div>
                    </div>
                  </div>
                  <div v-for="cg in layerIntro.cityGroups" :key="cg.name" class="pm-pgroup">
                    <h4><span class="pm-gd" :style="{ background: cg.color }"></span>{{ cg.name }} · 城市对接</h4>
                    <div class="pm-chips">
                      <PersonChip v-for="pid in cg.people" :key="pid" :pid="pid"
                        :pressed="leadPressed(pid)" @click="openPerson(pid)" />
                    </div>
                  </div>
                </template>
              </div>
            </div>
          </div>
        </aside>
      </div>
      <p class="pm-noresult" id="pm-mapempty" :hidden="!mapEmpty">没有找到匹配的城市、片区或对接人，可切换到「横向专项」按专项事项找人，或换个关键词试试。</p>
      <div class="pm-mask" id="pm-mask" :class="maskClass" @click="onMask"></div>
    </div>

    <div id="pm-hubview" ref="hubviewRef" :hidden="mode !== 'hub'">
      <div class="pm-hub" id="pm-hub">
        <div class="pm-hub-head">
          <h3>横向专项中枢</h3>
          <span>不按城市划分的专项统筹与协同对接，点击姓名看分工</span>
        </div>
        <div class="pm-hub-grid">
          <div v-for="col in hubView" :key="col.tid" class="pm-hub-col"
            :data-hubcol="col.tid" :class="{ hidden: col.colHidden }">
            <h4>{{ col.title }}</h4>
            <div v-for="(r, ri) in col.rows" :key="ri" class="pm-hub-row" data-hubrow
              :class="{ 'is-hit': r.hit, hidden: r.hidden }">
              <div class="pm-hr-scope">{{ r.scope }}<span v-if="r.sub" class="pm-mini">{{ r.sub }}</span></div>
              <div class="pm-chips">
                <PersonChip v-for="pid in r.people" :key="pid" :pid="pid"
                  :pressed="leadPressed(pid)" @click="openPerson(pid)" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <p class="pm-hub-empty" id="pm-hubempty" :hidden="!hubEmpty">没有找到匹配的人或专项，换个关键词（姓名 / 专项 / 协同部门）试试。</p>
    </div>

    <details class="pm-more" id="pm-more" :open="moreOpen" @toggle="onMoreToggle">
      <summary>重要群组 · 会议安排 · 数据说明</summary>
      <div class="pm-more-inner">
        <h4>重要业务群组</h4>
        <div v-for="(g, gi) in ORG.groups" :key="'g' + gi" class="pm-info-row">
          <b>{{ g[0] }}</b> <span>· {{ g[1] }}｜成员：{{ g[2] }}｜用途：{{ g[3] }}｜推送看板：{{ g[4] }}</span>
        </div>
        <p class="ov-note">群名片由群主统一拉群，本页不插入群名片，入群请联系对应群主。</p>
        <h4>会议安排</h4>
        <div v-for="(g, gi) in ORG.meetings" :key="'m' + gi" class="pm-info-row">
          <b>{{ g[0] }}</b> <span>· {{ g[1] }}｜参会：{{ g[2] }}｜议题：{{ g[3] }}</span>
        </div>
        <p class="pm-src">
          人员数据整理自《找人地图｜生活服务东部大区浙中北》（更新于 2026-06-08）：
          <a :href="ORG_SRC" target="_blank" rel="noopener noreferrer">查看原文档 ↗</a><br>
          任职与分工以原文档及团队最新通知为准；本页不含联系方式，请在飞书搜索姓名。
        </p>
      </div>
    </details>
    <div class="pm-toast" id="pm-toast" role="status" aria-live="polite" :class="{ show: toastShow }">{{ toastMsg }}</div>
  </div>
</template>
