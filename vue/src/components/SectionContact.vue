<script setup>
import { computed } from 'vue';
import { DB } from '@shared/data-store.js';
import PmAvatar from './people/PmAvatar.vue';

const props = defineProps({ section: { type: String, required: true } });
const name = computed(() => DB.poc.SECTION_CONTACTS?.[props.section]);
</script>

<template>
  <div v-if="name" class="pc-contact">
    <span aria-hidden="true"><PmAvatar :key="name" :name="name" :size="36" /></span>
    <span class="pc-contact-copy">
      <small>板块对接人 · POC</small>
      <strong>{{ name }}</strong>
    </span>
  </div>
</template>
