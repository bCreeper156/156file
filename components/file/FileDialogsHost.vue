<script setup lang="ts">
/** 统一挂载右键菜单相关对话框（重命名 / 属性 / 新建），状态由 useFileDialogsStore 驱动 */
import RenameDialog from './RenameDialog.vue'
import FilePropertiesDialog from './FilePropertiesDialog.vue'
import NewItemDialog from './NewItemDialog.vue'
</script>

<template>
  <RenameDialog />
  <FilePropertiesDialog />
  <NewItemDialog />
</template>
