/* Copyright JS Foundation and other contributors, http://js.foundation
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

#include "jerryscript.h"
#include "test-common.h"

/*
 * An object that is only reachable through a chain of properties, starting
 * at a host-held root, must not be collected. The iterative mark path
 * (JERRY_GC_MARK_LIMIT == 0) used to mark only the first level of children,
 * so the grandchild below was freed while still reachable. Running this test
 * with --gc-mark-limit=0 covers that path.
 */

static int free_count = 0;
static int marker;

static void
free_native (void *native_p, jerry_object_native_info_t *info_p)
{
  (void) native_p;
  (void) info_p;
  free_count++;
}

static const jerry_object_native_info_t native_info = {
  .free_cb = free_native,
  .number_of_references = 0,
  .offset_of_references = 0,
};

int
main (void)
{
  jerry_init (JERRY_INIT_EMPTY);

  jerry_value_t root = jerry_object ();
  jerry_value_t mid = jerry_object ();
  jerry_value_t leaf = jerry_object ();

  jerry_object_set_native_ptr (leaf, &native_info, &marker);

  jerry_value_free (jerry_object_set_sz (mid, "leaf", leaf));
  jerry_value_free (jerry_object_set_sz (root, "mid", mid));
  jerry_value_free (mid);
  jerry_value_free (leaf);

  /* root -> mid -> leaf: leaf is two hops from the host-held root. */
  jerry_heap_gc (JERRY_GC_PRESSURE_HIGH);
  TEST_ASSERT (free_count == 0);

  jerry_value_t mid_again = jerry_object_get_sz (root, "mid");
  jerry_value_t leaf_again = jerry_object_get_sz (mid_again, "leaf");
  TEST_ASSERT (jerry_object_has_native_ptr (leaf_again, &native_info));
  jerry_value_free (leaf_again);
  jerry_value_free (mid_again);

  /* Once the root is released, the whole chain is garbage and must be freed. */
  jerry_value_free (root);
  jerry_heap_gc (JERRY_GC_PRESSURE_HIGH);
  TEST_ASSERT (free_count == 1);

  jerry_cleanup ();
  return 0;
}
