import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(10, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(9, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(10, 19, 9, 19) == True{} : Bool}

law cell_2:
  {Model.cell(8, 19, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(9, 19, 8, 19) == True{} : Bool}

law cell_3:
  {Model.cell(7, 19, 20, 20, 12920, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(8, 19, 7, 19) == True{} : Bool}

law cell_4:
  {Model.cell(6, 19, 20, 20, 12750, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(7, 19, 6, 19) == True{} : Bool}

law cell_5:
  {Model.cell(5, 19, 20, 20, 12751, 0, False{}) == True{} : Bool}

law step_5:
  {Model.adjacent(6, 19, 5, 19) == True{} : Bool}

law cell_6:
  {Model.cell(4, 19, 20, 20, 12750, 0, False{}) == True{} : Bool}

law step_6:
  {Model.adjacent(5, 19, 4, 19) == True{} : Bool}

law cell_7:
  {Model.cell(4, 18, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_7:
  {Model.adjacent(4, 19, 4, 18) == True{} : Bool}

law cell_8:
  {Model.cell(4, 17, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_8:
  {Model.adjacent(4, 18, 4, 17) == True{} : Bool}

law cell_9:
  {Model.cell(4, 16, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_9:
  {Model.adjacent(4, 17, 4, 16) == True{} : Bool}

law cell_10:
  {Model.cell(4, 15, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_10:
  {Model.adjacent(4, 16, 4, 15) == True{} : Bool}

law cell_11:
  {Model.cell(3, 15, 20, 20, 12751, 0, False{}) == True{} : Bool}

law step_11:
  {Model.adjacent(4, 15, 3, 15) == True{} : Bool}

law cell_12:
  {Model.cell(3, 14, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_12:
  {Model.adjacent(3, 15, 3, 14) == True{} : Bool}

law cell_13:
  {Model.cell(3, 13, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_13:
  {Model.adjacent(3, 14, 3, 13) == True{} : Bool}

law cell_14:
  {Model.cell(3, 12, 20, 20, 12769, 0, False{}) == True{} : Bool}

law step_14:
  {Model.adjacent(3, 13, 3, 12) == True{} : Bool}

law cell_15:
  {Model.cell(3, 11, 20, 20, 12761, 0, False{}) == True{} : Bool}

law step_15:
  {Model.adjacent(3, 12, 3, 11) == True{} : Bool}

law cell_16:
  {Model.cell(3, 10, 20, 20, 12753, 0, False{}) == True{} : Bool}

law step_16:
  {Model.adjacent(3, 11, 3, 10) == True{} : Bool}

law cell_17:
  {Model.cell(3, 9, 20, 20, 12752, 0, False{}) == True{} : Bool}

law step_17:
  {Model.adjacent(3, 10, 3, 9) == True{} : Bool}

law cell_18:
  {Model.cell(3, 8, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_18:
  {Model.adjacent(3, 9, 3, 8) == True{} : Bool}

law cell_19:
  {Model.cell(3, 7, 20, 20, 12289, 0, False{}) == True{} : Bool}

law step_19:
  {Model.adjacent(3, 8, 3, 7) == True{} : Bool}

law cell_20:
  {Model.cell(3, 6, 20, 20, 12752, 0, False{}) == True{} : Bool}

law step_20:
  {Model.adjacent(3, 7, 3, 6) == True{} : Bool}
